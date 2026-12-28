import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { assertCanChange, Login } from '../lib/access';
import { qatarClock } from '../lib/qatar-time';
import { AppError } from '../middlewares/error.middleware';
import { approverId } from './overtime.service';
import { hoursBetween, PunchService } from './punch.service';
import { RealtimeService } from './realtime.service';
import { hoursText, RequestKind, StaffNewsService } from './staff-news.service';

const employee = { select: { firstName: true, lastName: true, empCode: true, department: true, profileImageUrl: true } };
const WEB_KEY: Record<RequestKind, string> = {
  LEAVE: 'leaves', LOAN: 'loans', EXPENSE: 'expenses', OVERTIME: 'overtimes', LETTER: 'letters', TIMEFIX: 'attendance'
};
export const LETTER_NAMES: Record<string, string> = {
  SALARY_CERTIFICATE: 'Salary certificate',
  NOC_DRIVING: 'No objection letter for driving licence',
  NOC_VISA: 'No objection letter for a visa',
  EXPERIENCE_CERT: 'Experience certificate'
};

export class ApprovalService {
  public static async getPendingApprovals(companyId: string) {
    const isSuper = companyId === 'PLATFORM_SUPER_ADMIN' || !companyId;
    const ofCompany = { employee: isSuper ? {} : { companyId } };

    const [leaves, loans, expenses, overtimes, letters, timeFixes] = await Promise.all([
      prisma.leaveRequest.findMany({ where: { ...ofCompany, status: 'PENDING' }, include: { employee } }),
      prisma.employeeLoan.findMany({ where: { ...ofCompany, status: 'PENDING_APPROVAL' }, include: { employee } }),
      prisma.expenseClaim.findMany({ where: { ...ofCompany, status: 'PENDING_APPROVAL' }, include: { employee } }),
      prisma.overtimeRecord.findMany({ where: { ...ofCompany, status: 'PENDING' }, include: { employee } }),
      prisma.letterRequest.findMany({ where: { ...ofCompany, status: 'PENDING' }, include: { employee } }),
      prisma.timeFixRequest.findMany({ where: { ...ofCompany, status: 'PENDING' }, include: { employee } })
    ]);

    const item = (type: RequestKind, raw: any, details: string, amountOrDuration: string) => ({
      id: raw.id as string, type, employee: raw.employee, details, amountOrDuration, date: raw.createdAt as Date, status: raw.status as string, raw
    });

    return [
      ...leaves.map((l) => item('LEAVE', l, `${l.leaveType} Leave`, `${l.daysRequested} Days`)),
      ...loans.map((l) => item('LOAN', l, l.type, `QAR ${l.totalAmount}`)),
      ...expenses.map((e) => item('EXPENSE', e, e.category, `QAR ${e.amount}`)),
      ...overtimes.map((o) => item('OVERTIME', o, `Overtime (${o.rateType === 'DAY_REGULAR' ? 'Regular' : 'Night/Weekend'})`, `${hoursText(o.hours)} (QAR ${o.totalAmount})`)),
      ...letters.map((l) => item('LETTER', l, LETTER_NAMES[l.letterType] || l.letterType, `For ${l.addressee}`)),
      ...timeFixes.map((t) => item('TIMEFIX', t, 'Time fix', `${qatarClock(t.checkIn)} to ${t.checkOut ? qatarClock(t.checkOut) : 'no time out'}`))
    ].sort((a, b) => b.date.getTime() - a.date.getTime());
  }

  public static async processAction(type: string, id: string, action: 'APPROVE' | 'REJECT', companyId: string, login: Login) {
    const kind = type.toUpperCase() as RequestKind;
    const approve = action === 'APPROVE';
    // Every lookup and every write below carries the company, so an id of another company is simply "not found".
    const where = { id, employee: companyId === 'PLATFORM_SUPER_ADMIN' ? {} : { companyId } };
    const include = { employee: { select: { userId: true, companyId: true } } };

    const find: Record<RequestKind, () => Promise<any>> = {
      LEAVE: () => prisma.leaveRequest.findFirst({ where, include }),
      LOAN: () => prisma.employeeLoan.findFirst({ where, include }),
      EXPENSE: () => prisma.expenseClaim.findFirst({ where, include }),
      OVERTIME: () => prisma.overtimeRecord.findFirst({ where, include }),
      LETTER: () => prisma.letterRequest.findFirst({ where, include }),
      TIMEFIX: () => prisma.timeFixRequest.findFirst({ where, include })
    };
    if (!Object.prototype.hasOwnProperty.call(find, kind)) throw new AppError('Invalid approval type', 400);

    const request = await find[kind]();
    if (!request) throw new AppError('Request not found', 404);
    if (kind === 'LETTER' && approve) {
      throw new AppError('Write the letter on the Letters page. Sending it answers this request.', 400);
    }

    const status = !approve ? 'REJECTED' : kind === 'LOAN' ? 'ACTIVE' : 'APPROVED';
    await assertCanChange(login, request, status);

    // The old status is part of the condition, so two people answering at once cannot both win.
    const once = { id, status: { in: ['PENDING', 'PENDING_APPROVAL'] } };
    await prisma.$transaction(async (db) => {
      const { count } = await this.write(db, kind, once, status, login);
      if (count === 0) throw new AppError('This request is already answered.', 409);
      if (kind === 'TIMEFIX' && approve) await this.applyTimeFix(db, request);
    });

    const updated = await find[kind]();
    const owner = request.employee.companyId;
    if (kind === 'LEAVE') RealtimeService.emitToCompany(owner, 'leaves:updated', { action: 'STATUS_CHANGED', id, status });
    StaffNewsService.webChanged(owner, WEB_KEY[kind]);
    await StaffNewsService.requestAnswered(kind, request.status, updated);
    return updated;
  }

  private static write(db: Prisma.TransactionClient, kind: RequestKind, where: any, status: string, login: Login): Promise<{ count: number }> {
    const by = status === 'REJECTED' ? null : login.id;
    switch (kind) {
      case 'LEAVE': return db.leaveRequest.updateMany({ where: { id: where.id, status: 'PENDING' }, data: { status: status as any, approvedBy: by } });
      case 'LOAN': return db.employeeLoan.updateMany({ where, data: { status } });
      case 'EXPENSE': return db.expenseClaim.updateMany({ where, data: { status } });
      case 'OVERTIME': return db.overtimeRecord.updateMany({
        where: { id: where.id, status: 'PENDING' },
        data: { status: status as any, approvedById: by && approverId(login) }
      });
      case 'LETTER': return db.letterRequest.updateMany({ where, data: { status, decidedBy: login.id } });
      case 'TIMEFIX': return db.timeFixRequest.updateMany({ where, data: { status, decidedBy: login.id } });
    }
  }

  private static async applyTimeFix(db: Prisma.TransactionClient, fix: { employeeId: string; date: Date; checkIn: Date; checkOut: Date | null }) {
    const { employeeId, date, checkIn, checkOut } = fix;
    await PunchService.lock(db, employeeId);
    const times = { checkIn, checkOut, ...(checkOut ? hoursBetween(checkIn, checkOut) : { regularHours: 0, overtimeHours: 0 }) };
    await db.attendanceRecord.upsert({
      where: { employeeId_date: { employeeId, date } },
      update: { ...times, checkInPlace: null, checkOutPlace: null },
      create: { employeeId, date, ...times }
    });
  }
}
