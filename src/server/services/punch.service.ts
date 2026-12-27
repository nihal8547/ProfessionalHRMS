import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { qatarClock, qatarDay } from '../lib/qatar-time';
import { AppError } from '../middlewares/error.middleware';

/** A punch still open after this long is a forgotten punch out, not a night shift. */
const OPEN_PUNCH_MS = 16 * 60 * 60 * 1000;

type Db = Prisma.TransactionClient;
type Staff = { id: string; companyId: string };

export const hoursBetween = (from: Date, to: Date) => {
  const worked = Number((Math.max(0, to.getTime() - from.getTime()) / 3600000).toFixed(2));
  return { regularHours: Math.min(worked, 8), overtimeHours: Math.max(0, Number((worked - 8).toFixed(2))) };
};

export class PunchService {
  /** The open punch if there is one, which may have started yesterday evening, or else today's record. */
  private static async find(db: Db, employeeId: string, at: Date) {
    const open = await db.attendanceRecord.findFirst({
      where: { employeeId, checkOut: null, checkIn: { gte: new Date(at.getTime() - OPEN_PUNCH_MS), lte: at } },
      orderBy: { checkIn: 'desc' }
    });
    return open || db.attendanceRecord.findUnique({ where: { employeeId_date: { employeeId, date: qatarDay(at) } } });
  }

  public static async current(employee: Staff) {
    const [record, company] = await Promise.all([
      this.find(prisma, employee.id, new Date()),
      prisma.company.findUnique({ where: { id: employee.companyId }, select: { attendanceQrOnly: true } })
    ]);
    return { record, qrOnly: Boolean(company?.attendanceQrOnly) };
  }

  /** Makes punches of one person wait for each other, so two at once cannot both count. */
  public static async lock(db: Db, employeeId: string) {
    await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${employeeId}))`;
  }

  /** In when nothing is open, out otherwise. `place` is the work place name for a QR scan. */
  public static async punch(db: Db, employeeId: string, at: Date, place: string | null = null) {
    const existing = await this.find(db, employeeId, at);

    if (!existing) {
      const record = await db.attendanceRecord.create({
        data: { employeeId, date: qatarDay(at), checkIn: at, checkInPlace: place, regularHours: 0, overtimeHours: 0 }
      });
      return { action: 'CLOCK_IN' as const, record, message: `You came in at ${qatarClock(at)}` };
    }

    const record = await db.attendanceRecord.update({
      where: { id: existing.id },
      data: { checkOut: at, checkOutPlace: place, ...hoursBetween(existing.checkIn || at, at) }
    });
    return existing.checkOut
      ? { action: 'CLOCK_OUT_UPDATED' as const, record, message: `Your time out is now ${qatarClock(at)}` }
      : { action: 'CLOCK_OUT' as const, record, message: `You left at ${qatarClock(at)}` };
  }

  /** The punch button, which has no location check. Refused when the company takes QR scans only. */
  public static async punchFromButton(employee: Staff) {
    const { qrOnly } = await this.current(employee);
    if (qrOnly) {
      throw new AppError('Your company takes attendance by QR code. Scan the code at your work place with the phone app.', 409);
    }
    return prisma.$transaction(async (db) => {
      await this.lock(db, employee.id);
      return this.punch(db, employee.id, new Date());
    });
  }
}
