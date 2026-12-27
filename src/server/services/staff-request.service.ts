import { prisma } from '../lib/prisma';
import { Login } from '../lib/access';
import { fromQatarClock, qatarClock, qatarDay } from '../lib/qatar-time';
import { AppError } from '../middlewares/error.middleware';
import { LETTER_NAMES } from './approval.service';
import { ExpenseService } from './expense.service';
import { LeaveService } from './leave.service';
import { LoanService } from './loan.service';
import { OvertimeService } from './overtime.service';
import { RealtimeService } from './realtime.service';
import { StaffAppService } from './staff-app.service';
import { hoursText, RequestKind, StaffNewsService } from './staff-news.service';

const DAY_MS = 24 * 60 * 60 * 1000;
const day = (text: string) => new Date(`${text}T00:00:00.000Z`);
const key = (date: Date) => date.toISOString().slice(0, 10);

/** The app shows one set of words for all kinds. */
const STATE: Record<string, string> = {
  PENDING: 'WAITING', PENDING_APPROVAL: 'WAITING', APPROVED: 'APPROVED', ACTIVE: 'APPROVED', REJECTED: 'DECLINED', CANCELLED: 'CANCELLED',
  PAID: 'PAID', PAID_IN_PAYROLL: 'PAID', FULLY_PAID: 'PAID', CLOSED: 'PAID', READY: 'READY'
};

export class StaffRequestService {
  public static async list(login: Login) {
    const { id: employeeId } = await StaffAppService.me(login);
    const query = { where: { employeeId }, orderBy: { createdAt: 'desc' as const }, take: 100 };
    const [leaves, loans, expenses, overtimes, letters, fixes] = await Promise.all([
      prisma.leaveRequest.findMany(query), prisma.employeeLoan.findMany(query), prisma.expenseClaim.findMany(query),
      prisma.overtimeRecord.findMany(query), prisma.letterRequest.findMany(query), prisma.timeFixRequest.findMany(query)
    ]);
    const row = (kind: RequestKind, r: { id: string; status: string; createdAt: Date }, info: object) =>
      ({ id: r.id, kind, state: STATE[r.status] || r.status, sentAt: r.createdAt, ...info });

    return [
      ...leaves.map((l) => row('LEAVE', l, { type: l.leaveType, days: Number(l.daysRequested), from: key(l.startDate), to: key(l.endDate), note: l.reason, file: l.attachmentUrl })),
      ...loans.map((l) => row('LOAN', l, { type: l.type, amount: Number(l.totalAmount), months: l.installments, monthly: Number(l.monthlyDeduction), left: Number(l.remainingAmount), note: l.reason })),
      ...expenses.map((e) => row('EXPENSE', e, { type: e.category, amount: Number(e.amount), from: key(e.claimDate), note: e.description, file: e.receiptUrl })),
      ...overtimes.map((o) => row('OVERTIME', o, { minutes: Math.round(Number(o.hours) * 60), from: key(o.date), note: o.reason })),
      ...letters.map((l) => row('LETTER', l, { type: LETTER_NAMES[l.letterType] || l.letterType, note: l.addressee, letterId: l.letterId })),
      ...fixes.map((f) => row('TIMEFIX', f, { type: f.reason, from: key(f.date), in: qatarClock(f.checkIn), out: f.checkOut && qatarClock(f.checkOut), note: f.note }))
    ].sort((a, b) => b.sentAt.getTime() - a.sentAt.getTime());
  }

  public static async askLeave(login: Login, data: { type: string; from: string; to: string; reason?: string; file?: string }) {
    const { id: employeeId } = await StaffAppService.me(login);
    const startDate = day(data.from);
    const endDate = day(data.to);
    const clash = await prisma.leaveRequest.findFirst({
      where: { employeeId, status: { in: ['PENDING', 'APPROVED'] }, startDate: { lte: endDate }, endDate: { gte: startDate } }
    });
    if (clash) throw new AppError(`You already have leave from ${key(clash.startDate)} to ${key(clash.endDate)}.`, 409);

    // The number of days is counted here, not taken from the phone.
    return LeaveService.applyLeave(login.companyId, login, {
      employeeId, leaveType: data.type, startDate, endDate, reason: data.reason, attachmentUrl: data.file,
      daysRequested: Math.round((endDate.getTime() - startDate.getTime()) / DAY_MS) + 1
    });
  }

  public static async askOvertime(login: Login, data: { date: string; minutes: number; reason: string }) {
    const { id: employeeId } = await StaffAppService.me(login);
    const date = day(data.date);
    this.notInFuture(date);
    const already = await prisma.overtimeRecord.findFirst({ where: { employeeId, date, status: { not: 'REJECTED' } } });
    if (already) throw new AppError(`You already sent ${hoursText(already.hours)} of overtime for this day.`, 409);
    return OvertimeService.logOvertime(login.companyId, {
      employeeId, date, hours: Number((data.minutes / 60).toFixed(2)), reason: data.reason,
      // Friday is the rest day in Qatar. HR can change the rate before approving.
      rateType: date.getUTCDay() === 5 ? 'NIGHT_WEEKEND' : 'DAY_REGULAR'
    }, login);
  }

  public static async askExpense(login: Login, data: { category: string; amount: number; date: string; description: string; file?: string }) {
    const { id: employeeId } = await StaffAppService.me(login);
    this.notInFuture(day(data.date));
    return ExpenseService.submitExpense(login.companyId, {
      employeeId, category: data.category, amount: data.amount, description: data.description, claimDate: day(data.date), receiptUrl: data.file
    }, login);
  }

  public static async askLoan(login: Login, data: { type: string; amount: number; months: number; reason: string }) {
    const { id: employeeId } = await StaffAppService.me(login);
    return LoanService.issueLoan(login.companyId, {
      employeeId, type: data.type, totalAmount: data.amount, installments: data.months, reason: data.reason
    }, login);
  }

  public static async askLetter(login: Login, data: { type: string; addressee: string; language: string; note?: string }) {
    const { id: employeeId } = await StaffAppService.me(login);
    const request = await prisma.letterRequest.create({
      data: { employeeId, letterType: data.type, addressee: data.addressee, language: data.language, note: data.note }
    });
    StaffNewsService.webChanged(login.companyId, 'letters');
    return request;
  }

  public static async askTimeFix(login: Login, data: { date: string; in: string; out?: string; reason: string; note?: string }) {
    const { id: employeeId } = await StaffAppService.me(login);
    const date = day(data.date);
    this.notInFuture(date);
    const waiting = await prisma.timeFixRequest.findFirst({ where: { employeeId, date, status: 'PENDING' } });
    if (waiting) throw new AppError('You already asked HR to fix this day.', 409);

    const checkIn = fromQatarClock(date, data.in);
    let checkOut = data.out ? fromQatarClock(date, data.out) : null;
    // A time out before the time in means the shift ended after midnight.
    if (checkOut && checkOut <= checkIn) checkOut = new Date(checkOut.getTime() + DAY_MS);
    if (checkIn > new Date() || (checkOut && checkOut > new Date())) throw new AppError('This time has not come yet.', 400);

    const request = await prisma.timeFixRequest.create({ data: { employeeId, date, checkIn, checkOut, reason: data.reason, note: data.note } });
    StaffNewsService.webChanged(login.companyId, 'attendance');
    return request;
  }

  /** Takes back a request that nobody has answered yet. */
  public static async cancel(login: Login, kind: RequestKind, id: string) {
    const { id: employeeId } = await StaffAppService.me(login);
    const mine = { id, employeeId };
    const run: Record<RequestKind, () => Promise<{ count: number }>> = {
      LEAVE: () => prisma.leaveRequest.deleteMany({ where: { ...mine, status: 'PENDING' } }),
      LOAN: () => prisma.employeeLoan.deleteMany({ where: { ...mine, status: 'PENDING_APPROVAL' } }),
      EXPENSE: () => prisma.expenseClaim.deleteMany({ where: { ...mine, status: 'PENDING_APPROVAL' } }),
      OVERTIME: () => prisma.overtimeRecord.deleteMany({ where: { ...mine, status: 'PENDING' } }),
      LETTER: () => prisma.letterRequest.deleteMany({ where: { ...mine, status: 'PENDING' } }),
      TIMEFIX: () => prisma.timeFixRequest.deleteMany({ where: { ...mine, status: 'PENDING' } })
    };
    const { count } = await run[kind]();
    if (count === 0) throw new AppError('HR already answered this request, so it cannot be taken back.', 409);
    const entity: Record<RequestKind, string> = { LEAVE: 'leaves', LOAN: 'loans', EXPENSE: 'expenses', OVERTIME: 'overtimes', LETTER: 'letters', TIMEFIX: 'attendance' };
    if (kind === 'LEAVE') RealtimeService.emitToCompany(login.companyId, 'leaves:updated', { action: 'DELETED', id });
    StaffNewsService.webChanged(login.companyId, entity[kind]);
  }

  private static notInFuture(date: Date) {
    if (date > qatarDay()) throw new AppError('This day has not come yet.', 400);
  }
}
