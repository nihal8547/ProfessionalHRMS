import { createHash, randomBytes } from 'crypto';
import { WorkPlace } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { qatarClock } from '../lib/qatar-time';
import { AppError } from '../middlewares/error.middleware';
import { PunchService } from './punch.service';

/** A code is on the screen for 15 seconds and works for 20, so one scanned at the last moment still counts. */
const SHOWN_MS = 15_000;
const VALID_MS = 20_000;
/** A second scan this soon is a mistake, not a punch out. */
const REPEAT_MS = 5 * 60_000;
/** A reading vaguer than this (or than the place itself) cannot say where the phone is. */
const MAX_ACCURACY_M = 100;
const PREFIX = 'ALFA-ATT:';

const REFUSED = {
  NOT_A_CODE: 'This is not an attendance code. Scan the code on the screen at your work place.',
  WRONG_COMPANY: 'This code belongs to another company.',
  EXPIRED: 'This code is too old. Scan the new one on the screen.',
  USED: 'Someone already used this code. Scan the new one on the screen.',
  FAKE_LOCATION: 'Your phone is sending a false location. Turn that app off and scan again.',
  WEAK_LOCATION: 'Your phone does not know exactly where you are. Wait a moment near a window and scan again.',
  OUTSIDE: 'You are not at the work place, so your attendance was not saved.'
} as const;
type Reason = keyof typeof REFUSED;

const refuse = (reason: Reason) => Object.assign(new AppError(REFUSED[reason], 409), { code: `QR_${reason}` });
const hash = (token: string) => createHash('sha256').update(token).digest('hex');

/** Metres between two points on the ground. */
export const metresBetween = (aLat: number, aLng: number, bLat: number, bLng: number) => {
  const rad = Math.PI / 180;
  const h = Math.sin(((bLat - aLat) * rad) / 2) ** 2
    + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(((bLng - aLng) * rad) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)));
};

const publicPlace = ({ displayTokenHash, ...place }: WorkPlace) => ({ ...place, hasScreenLink: Boolean(displayTokenHash) });

export interface ScanInput {
  code: string;
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  mocked?: boolean | null;
}

export class AttendanceQrService {
  private static async ownPlace(companyId: string, id: string) {
    const place = await prisma.workPlace.findFirst({ where: { id, companyId } });
    if (!place) throw new AppError('Work place not found', 404);
    return place;
  }

  public static async overview(companyId: string) {
    const [company, places] = await Promise.all([
      prisma.company.findUnique({ where: { id: companyId }, select: { attendanceQrOnly: true } }),
      prisma.workPlace.findMany({ where: { companyId }, orderBy: { createdAt: 'asc' } })
    ]);
    return { qrOnly: Boolean(company?.attendanceQrOnly), places: places.map(publicPlace) };
  }

  public static async setQrOnly(companyId: string, qrOnly: boolean) {
    if (qrOnly && (await prisma.workPlace.count({ where: { companyId } })) === 0) {
      throw new AppError('Add a work place first. Without one, nobody could mark attendance.', 409);
    }
    await prisma.company.update({ where: { id: companyId }, data: { attendanceQrOnly: qrOnly } });
    return { qrOnly };
  }

  public static async createPlace(companyId: string, data: { name: string; latitude: number; longitude: number; radiusM: number }) {
    const { name, latitude, longitude, radiusM } = data;
    return publicPlace(await prisma.workPlace.create({ data: { companyId, name: name.trim(), latitude, longitude, radiusM } }));
  }

  public static async updatePlace(companyId: string, id: string, data: { name: string; latitude: number; longitude: number; radiusM: number }) {
    await this.ownPlace(companyId, id);
    const { name, latitude, longitude, radiusM } = data;
    return publicPlace(await prisma.workPlace.update({ where: { id }, data: { name: name.trim(), latitude, longitude, radiusM } }));
  }

  public static async deletePlace(companyId: string, id: string) {
    await this.ownPlace(companyId, id);
    const { qrOnly, places } = await this.overview(companyId);
    if (qrOnly && places.length === 1) {
      throw new AppError('This is your only work place. Allow the punch button again before you delete it.', 409);
    }
    await prisma.workPlace.delete({ where: { id } });
  }

  /** Makes a new key for the gate screen. The old link stops working. */
  public static async createScreenKey(companyId: string, id: string) {
    await this.ownPlace(companyId, id);
    const key = randomBytes(24).toString('base64url');
    await prisma.workPlace.update({ where: { id }, data: { displayTokenHash: hash(key) } });
    return { key };
  }

  public static async removeScreenKey(companyId: string, id: string) {
    await this.ownPlace(companyId, id);
    await prisma.workPlace.update({ where: { id }, data: { displayTokenHash: null } });
  }

  public static async showForCompany(companyId: string, placeId: string) {
    return this.show(await this.ownPlace(companyId, placeId));
  }

  public static async showForScreen(key: string) {
    const place = key ? await prisma.workPlace.findUnique({ where: { displayTokenHash: hash(key) } }) : null;
    if (!place) throw new AppError('This screen link no longer works. Ask HR for a new one.', 404);
    const subscription = await prisma.subscription.findUnique({ where: { companyId: place.companyId }, select: { status: true } });
    if (subscription?.status === 'SUSPENDED') throw new AppError('This company account is paused.', 403);
    return this.show(place);
  }

  /** The code to show now, plus the last person who scanned here. Screens of one place share a code. */
  private static async show(place: WorkPlace) {
    const now = Date.now();
    const lastScanPromise = prisma.attendanceScan.findFirst({
      where: { workPlaceId: place.id, result: { startsWith: 'CLOCK' }, createdAt: { gte: new Date(now - 60_000) } },
      orderBy: { createdAt: 'desc' },
      include: { employee: { select: { firstName: true, lastName: true } } }
    });

    let code = await prisma.attendanceQrCode.findFirst({
      where: { workPlaceId: place.id, usedAt: null, expiresAt: { gt: new Date(now + VALID_MS - SHOWN_MS) } },
      orderBy: { expiresAt: 'desc' }
    });
    if (!code) {
      await prisma.attendanceQrCode.deleteMany({ where: { workPlaceId: place.id, expiresAt: { lt: new Date(now - 24 * 3600_000) } } });
      code = await prisma.attendanceQrCode.create({
        data: {
          code: randomBytes(18).toString('base64url'),
          companyId: place.companyId,
          workPlaceId: place.id,
          expiresAt: new Date(now + VALID_MS)
        }
      });
    }

    const last = await lastScanPromise;
    return {
      place: place.name,
      qr: PREFIX + code.code,
      changesInMs: Math.max(0, code.expiresAt.getTime() - (VALID_MS - SHOWN_MS) - now),
      lastScan: last && {
        id: last.id,
        name: `${last.employee.firstName} ${last.employee.lastName}`,
        action: last.result,
        time: qatarClock(last.createdAt)
      }
    };
  }

  /** Staff scan from the phone app. Company, date and time come from the server, never from the phone. */
  public static async scan(userId: string, input: ScanInput) {
    const employee = await prisma.employee.findFirst({ where: { userId }, select: { id: true, companyId: true } });
    if (!employee) throw new AppError('Your login is not linked to an employee. Ask HR.', 404);

    const at = new Date();
    const code = input.code.startsWith(PREFIX)
      ? await prisma.attendanceQrCode.findUnique({ where: { code: input.code.slice(PREFIX.length) }, include: { workPlace: true } })
      : null;
    // Another company's place must not appear in this company's records.
    const place = code && code.companyId === employee.companyId ? code.workPlace : null;
    const distanceM = place ? Math.round(metresBetween(input.latitude, input.longitude, place.latitude, place.longitude)) : null;

    const log = (result: string) => ({
      companyId: employee.companyId,
      employeeId: employee.id,
      workPlaceId: place?.id ?? null,
      result,
      latitude: input.latitude,
      longitude: input.longitude,
      accuracyM: input.accuracy ?? null,
      distanceM,
      createdAt: at
    });
    const fail = async (reason: Reason) => {
      await prisma.attendanceScan.create({ data: log(reason) });
      return refuse(reason);
    };

    if (!code) throw await fail('NOT_A_CODE');
    if (!place || distanceM === null) throw await fail('WRONG_COMPANY');
    if (code.expiresAt <= at) throw await fail('EXPIRED');
    if (input.mocked) throw await fail('FAKE_LOCATION');
    if (input.accuracy == null || input.accuracy > Math.max(MAX_ACCURACY_M, place.radiusM)) throw await fail('WEAK_LOCATION');
    if (distanceM > place.radiusM) throw await fail('OUTSIDE');

    const result = await prisma.$transaction(async (db) => {
      await PunchService.lock(db, employee.id);

      const recent = await db.attendanceScan.findFirst({
        where: { employeeId: employee.id, result: { startsWith: 'CLOCK' }, createdAt: { gt: new Date(at.getTime() - REPEAT_MS) } },
        orderBy: { createdAt: 'desc' }
      });
      if (recent) {
        return { action: 'ALREADY_SAVED' as const, message: `Already saved at ${qatarClock(recent.createdAt)}`, time: recent.createdAt };
      }

      // Only one scan can turn usedAt from empty to a time, so a code never counts twice.
      const taken = await db.attendanceQrCode.updateMany({ where: { id: code.id, usedAt: null }, data: { usedAt: at } });
      if (taken.count === 0) return null;

      const punch = await PunchService.punch(db, employee.id, at, place.name);
      await db.attendanceScan.create({ data: log(punch.action) });
      return { ...punch, time: at };
    });

    if (!result) throw await fail('USED');
    return { ...result, place: place.name };
  }

  /** Scans that were refused, newest first, so HR can see who tried from where. */
  public static async refusedScans(companyId: string) {
    const scans = await prisma.attendanceScan.findMany({
      where: { companyId, result: { in: ['OUTSIDE', 'FAKE_LOCATION', 'WRONG_COMPANY'] } },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: {
        employee: { select: { firstName: true, lastName: true, empCode: true } },
        workPlace: { select: { name: true } }
      }
    });
    return scans.map((s) => ({
      id: s.id,
      name: `${s.employee.firstName} ${s.employee.lastName}`,
      empCode: s.employee.empCode,
      place: s.workPlace?.name ?? null,
      reason: s.result,
      distanceM: s.distanceM,
      at: s.createdAt
    }));
  }
}
