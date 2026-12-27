import { prisma } from '../lib/prisma';
import { qatarDay } from '../lib/qatar-time';
import { AppError } from '../middlewares/error.middleware';
import { shortDate, StaffNewsService } from './staff-news.service';

export class ScheduleService {
  /** Saves shifts for days, and tells staff in the app when a day that was already planned changes. */
  public static async assign(companyId: string, assignments: any[]) {
    // One entry per person and day. The last one wins, as it did when they were saved one after another.
    const wanted = new Map<string, { employeeId: string; date: Date; shiftId: string | null; isOffDay: boolean }>();
    for (const a of assignments) {
      const date = new Date(a?.date);
      if (!a?.employeeId || Number.isNaN(date.getTime())) throw new AppError('Every row needs a person and a date', 400);
      date.setUTCHours(0, 0, 0, 0);
      wanted.set(`${a.employeeId} ${date.toISOString()}`, {
        employeeId: String(a.employeeId), date, shiftId: a.shiftId ? String(a.shiftId) : null, isOffDay: Boolean(a.isOffDay)
      });
    }
    const rows = [...wanted.values()];

    const employeeIds = [...new Set(rows.map((r) => r.employeeId))];
    const shiftIds = [...new Set(rows.flatMap((r) => r.shiftId ? [r.shiftId] : []))];
    const [people, shifts, before] = await Promise.all([
      prisma.employee.count({ where: { id: { in: employeeIds }, companyId } }),
      prisma.shift.findMany({ where: { id: { in: shiftIds }, companyId } }),
      prisma.shiftAssignment.findMany({
        where: { employeeId: { in: employeeIds }, date: { in: rows.map((r) => r.date) }, employee: { companyId } }
      })
    ]);
    if (people !== employeeIds.length || shifts.length !== shiftIds.length) {
      throw new AppError('A person or shift in this list does not belong to your company', 404);
    }

    const old = new Map(before.map((b) => [`${b.employeeId} ${b.date.toISOString()}`, b]));
    const changed = rows.filter((r) => {
      const was = old.get(`${r.employeeId} ${r.date.toISOString()}`);
      return was && (was.shiftId !== r.shiftId || was.isOffDay !== r.isOffDay);
    });
    const now = new Date();

    await prisma.$transaction(rows.map((r) => prisma.shiftAssignment.upsert({
      where: { employeeId_date: { employeeId: r.employeeId, date: r.date } },
      update: { shiftId: r.shiftId, isOffDay: r.isOffDay, ...(changed.includes(r) ? { changedAt: now } : {}) },
      create: r
    })));

    const today = qatarDay(now).getTime();
    await StaffNewsService.add(changed.filter((r) => r.date.getTime() >= today).map((r) => {
      const shift = shifts.find((s) => s.id === r.shiftId);
      return {
        employeeId: r.employeeId,
        kind: 'SCHEDULE' as const,
        title: 'Your schedule changed',
        body: `${shortDate(r.date)}: ${r.isOffDay || !shift ? 'Day off' : `${shift.name}, ${shift.startTime} to ${shift.endTime}`}`
      };
    }));
  }
}
