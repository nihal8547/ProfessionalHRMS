import bcrypt from 'bcryptjs';
import { AttendanceRecord, Employee, Shift } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { canApprove, Login } from '../lib/access';
import { qatarDay, qatarMinutes } from '../lib/qatar-time';
import { AppError } from '../middlewares/error.middleware';
import { ApprovalService } from './approval.service';
import { LeaveBalanceService } from './leave-balance.service';
import { PunchService } from './punch.service';
import { RealtimeService } from './realtime.service';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Same grace as the timesheet in the HRMS: 15 minutes, and 08:00 when no shift is planned. */
const GRACE_MINUTES = 15;
const DEFAULT_START = 8 * 60;
/** A time in that is still open after this long is a forgotten scan, not a long shift. */
const OPEN_MS = 16 * 60 * 60 * 1000;

const key = (date: Date) => date.toISOString().slice(0, 10);
const toDay = (text: string) => new Date(`${text}T00:00:00.000Z`);
const clock = (text: string) => {
  const [h, m] = text.split(':').map(Number);
  return h * 60 + (m || 0);
};
const span = (from: string, to: string) => (clock(to) - clock(from) + 1440) % 1440;
const plannedMinutes = (shift: Shift) =>
  span(shift.startTime, shift.endTime) + (shift.splitStartTime && shift.splitEndTime ? span(shift.splitStartTime, shift.splitEndTime) : 0);

const worked = (record: AttendanceRecord, now: Date) => {
  if (!record.checkIn) return { worked: 0, extra: 0, open: false, forgot: false };
  if (record.checkOut) {
    const extra = Math.round(Number(record.overtimeHours) * 60);
    return { worked: Math.round(Number(record.regularHours) * 60) + extra, extra, open: false, forgot: false };
  }
  const ms = now.getTime() - record.checkIn.getTime();
  if (ms < 0 || ms > OPEN_MS) return { worked: 0, extra: 0, open: false, forgot: true };
  const minutes = Math.floor(ms / 60000);
  return { worked: minutes, extra: Math.max(0, minutes - 480), open: true, forgot: false };
};

const isLate = (checkIn: Date, shift: Shift | null | undefined) => {
  let after = qatarMinutes(checkIn) - (shift ? clock(shift.startTime) : DEFAULT_START);
  if (after < -720) after += 1440; // came in after midnight for a shift that starts before it
  return after > GRACE_MINUTES;
};

export class StaffAppService {
  /** The staff record of this login. Everything in the app hangs on this one record, never on an id from the phone. */
  public static async me(login: Login): Promise<Employee> {
    const employee = await prisma.employee.findFirst({ where: { userId: login.id, companyId: login.companyId } });
    if (!employee) throw new AppError('This login has no staff record. Ask HR to link it to you.', 404);
    return employee;
  }

  /** One row for every day in the range, worked or not. */
  public static async days(employee: Employee, fromText: string, toText: string) {
    const from = toDay(fromText);
    const to = toDay(toText);
    if (to < from || to.getTime() - from.getTime() > 100 * DAY_MS) throw new AppError('Choose at most 100 days', 400);

    const where = { employeeId: employee.id, date: { gte: from, lte: to } };
    const [records, plans, leaves] = await Promise.all([
      prisma.attendanceRecord.findMany({ where }),
      prisma.shiftAssignment.findMany({ where, include: { shift: true } }),
      prisma.leaveRequest.findMany({ where: { employeeId: employee.id, status: 'APPROVED', startDate: { lte: to }, endDate: { gte: from } } })
    ]);
    const recordOf = new Map(records.map((r) => [key(r.date), r]));
    const planOf = new Map(plans.map((p) => [key(p.date), p]));
    const now = new Date();

    const rows = [];
    for (let at = from.getTime(); at <= to.getTime(); at += DAY_MS) {
      const day = new Date(at);
      const date = key(day);
      const record = recordOf.get(date);
      const plan = planOf.get(date);
      const shift = plan?.shift;
      const leave = leaves.find((l) => l.startDate <= day && l.endDate >= day);
      rows.push({
        date,
        in: record?.checkIn ?? null,
        out: record?.checkOut ?? null,
        inPlace: record?.checkInPlace ?? null,
        outPlace: record?.checkOutPlace ?? null,
        ...(record ? worked(record, now) : { worked: 0, extra: 0, open: false, forgot: false }),
        late: Boolean(record?.checkIn && isLate(record.checkIn, shift)),
        holiday: Boolean(record?.isHoliday),
        leave: leave?.leaveType ?? null,
        off: Boolean(plan?.isOffDay),
        changedAt: plan?.changedAt ?? null,
        shift: shift && {
          name: shift.name, start: shift.startTime, end: shift.endTime,
          splitStart: shift.splitStartTime, splitEnd: shift.splitEndTime, minutes: plannedMinutes(shift)
        } || null
      });
    }
    return rows;
  }

  public static async home(login: Login) {
    const employee = await this.me(login);
    const today = qatarDay();
    const month = key(today).slice(0, 8) + '01';
    const weekStart = new Date(today.getTime() - today.getUTCDay() * DAY_MS);
    const from = month < key(weekStart) ? month : key(weekStart);
    // To the end of next week, so that "next shifts" has enough to show.
    const to = key(new Date(weekStart.getTime() + 20 * DAY_MS));

    const [days, { record, qrOnly }, summary] = await Promise.all([
      this.days(employee, from, to), PunchService.current(employee), this.summary(login, employee)
    ]);
    // An open punch may have started yesterday evening, so it is sent on its own.
    const status = record?.checkIn ? { date: key(record.date), in: record.checkIn, out: record.checkOut, place: record.checkInPlace, ...worked(record, new Date()) } : null;
    return { ...summary, today: key(today), now: new Date(), status, qrOnly, days };
  }

  /** Who is signed in, and the small numbers shown beside menu items. */
  public static async summary(login: Login, person?: Employee) {
    const employee = person || await this.me(login);
    const today = qatarDay();
    const mayApprove = await canApprove(login);
    const [user, company, balance, unread, approvals, payslip, paper, review] = await Promise.all([
      prisma.user.findUniqueOrThrow({ where: { id: login.id }, select: { email: true, profileImageUrl: true } }),
      prisma.company.findUniqueOrThrow({ where: { id: login.companyId }, select: { nameEn: true, nameAr: true, logoUrl: true } }),
      LeaveBalanceService.getEmployeeBalance(employee.id),
      prisma.staffNews.count({ where: { employeeId: employee.id, readAt: null } }),
      mayApprove ? ApprovalService.getPendingApprovals(login.companyId).then((list) => list.length) : 0,
      prisma.payrollItem.findFirst({
        where: { employeeId: employee.id, batch: { status: { in: ['APPROVED', 'PAID'] } } },
        orderBy: [{ batch: { year: 'desc' } }, { batch: { month: 'desc' } }],
        select: { batch: { select: { month: true, year: true } } }
      }),
      prisma.employeeDocument.findFirst({ where: { employeeId: employee.id, expiryDate: { gte: today } }, orderBy: { expiryDate: 'asc' } }),
      prisma.performanceAppraisal.findFirst({ where: { employeeId: employee.id }, orderBy: { createdAt: 'desc' }, select: { status: true, rating: true } })
    ]);
    return {
      person: {
        id: employee.id, firstName: employee.firstName, lastName: employee.lastName, empCode: employee.empCode,
        designation: employee.designation, department: employee.department, phone: employee.phone, qidNumber: employee.qidNumber,
        nationality: employee.nationality, joinDate: key(employee.joinDate), bankName: employee.bankName, bankIban: employee.bankIban,
        photo: employee.profileImageUrl || user.profileImageUrl, email: user.email
      },
      company,
      leave: { left: balance.balanceLeaves, used: balance.usedLeaves, total: balance.totalEntitledLeaves },
      unread,
      canApprove: mayApprove,
      approvals,
      lastPayslip: payslip?.batch ?? null,
      nextPaper: paper && { type: paper.docType, title: paper.title, ends: key(paper.expiryDate) },
      lastReview: review && { status: review.status, rating: review.rating && Number(review.rating) }
    };
  }

  public static async payslips(login: Login) {
    const { id } = await this.me(login);
    const items = await prisma.payrollItem.findMany({
      where: { employeeId: id, batch: { status: { in: ['APPROVED', 'PAID'] } } },
      orderBy: [{ batch: { year: 'desc' } }, { batch: { month: 'desc' } }],
      include: { batch: { select: { month: true, year: true, status: true } } }
    });
    return items.map((item) => {
      const n = (value: unknown) => Number(value);
      return {
        id: item.id, month: item.batch.month, year: item.batch.year, paid: item.batch.status === 'PAID', net: n(item.netSalary),
        plus: [
          { label: 'Basic', amount: n(item.basicSalary) },
          { label: 'Housing', amount: n(item.housingAllowance) },
          { label: 'Transport', amount: n(item.transportAllowance) },
          { label: 'Other allowances', amount: n(item.otherAllowances) },
          { label: 'Overtime', amount: n(item.extraHoursPay) }
        ],
        minus: [
          { label: 'Days absent', amount: n(item.absenceDeduction) },
          { label: 'Sick leave', amount: n(item.sickLeaveDeduction) },
          { label: 'Other', amount: n(item.otherDeductions) }
        ]
      };
    });
  }

  public static async papers(login: Login) {
    const { id } = await this.me(login);
    const [documents, letters] = await Promise.all([
      prisma.employeeDocument.findMany({ where: { employeeId: id }, orderBy: { expiryDate: 'asc' } }),
      prisma.issuedLetter.findMany({ where: { employeeId: id }, orderBy: { issuedDate: 'desc' } })
    ]);
    return {
      documents: documents.map((d) => ({
        id: d.id, type: d.docType, title: d.title, ends: key(d.expiryDate),
        url: d.documentUrl && d.documentUrl !== 'pending' ? d.documentUrl : null
      })),
      letters: letters.map((l) => ({ id: l.id, type: l.letterType, date: l.issuedDate, content: l.content, url: l.fileUrl || null }))
    };
  }

  /** The company details printed on top of payslips and letters. */
  public static async paperHead(login: Login) {
    return prisma.company.findUniqueOrThrow({
      where: { id: login.companyId },
      select: { nameEn: true, nameAr: true, crNumber: true, establishmentCard: true, logoUrl: true, documentHeader: true, documentFooter: true }
    });
  }

  public static async reviews(login: Login) {
    const { id } = await this.me(login);
    const list = await prisma.performanceAppraisal.findMany({
      where: { employeeId: id }, include: { template: { select: { name: true, questions: true } } }, orderBy: { createdAt: 'desc' }
    });
    const reviewers = await prisma.user.findMany({
      where: { companyId: login.companyId, id: { in: list.flatMap((r) => r.reviewerId ? [r.reviewerId] : []) } },
      select: { id: true, name: true, employee: { select: { firstName: true, lastName: true } } }
    });
    return list.map((r) => {
      const done = r.status === 'COMPLETED';
      const reviewer = reviewers.find((u) => u.id === r.reviewerId);
      return {
        id: r.id, period: r.reviewPeriod, status: r.status, dueDate: r.dueDate && key(r.dueDate),
        canWrite: !r.selfEvaluatedAt && ['SELF_EVALUATION_PENDING', 'OVERDUE'].includes(r.status),
        reviewer: reviewer?.employee ? `${reviewer.employee.firstName} ${reviewer.employee.lastName}` : reviewer?.name ?? null,
        questions: r.template?.questions ?? [],
        mine: r.selfEvaluation,
        // The manager's part stays hidden until it is finished.
        manager: done ? r.managerEvaluation : null,
        rating: done && r.rating ? Number(r.rating) : null,
        comments: done ? r.comments : null
      };
    });
  }

  public static async news(login: Login) {
    const { id } = await this.me(login);
    return prisma.staffNews.findMany({
      where: { employeeId: id }, orderBy: { createdAt: 'desc' }, take: 60,
      select: { id: true, kind: true, title: true, body: true, refId: true, readAt: true, createdAt: true }
    });
  }

  public static async markNewsRead(login: Login) {
    const { id } = await this.me(login);
    await prisma.staffNews.updateMany({ where: { employeeId: id, readAt: null }, data: { readAt: new Date() } });
  }

  public static async updateProfile(login: Login, data: { phone?: string; bankName?: string; bankIban?: string; photo?: string }) {
    const { id } = await this.me(login);
    const { photo, ...rest } = data;
    await prisma.employee.update({ where: { id }, data: { ...rest, ...(photo ? { profileImageUrl: photo } : {}) } });
    if (photo) await prisma.user.update({ where: { id: login.id }, data: { profileImageUrl: photo } });
    RealtimeService.emitToCompany(login.companyId, 'data:changed', { entity: 'employees' });
    return this.summary(login);
  }

  public static async changePassword(login: Login, current: string, next: string) {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: login.id } });
    if (!(await bcrypt.compare(current, user.password))) throw new AppError('The password you have now is not correct.', 400);
    if (current === next) throw new AppError('Choose a password that is different from the one you have now.', 400);
    const passwordChangedAt = new Date();
    await prisma.user.update({ where: { id: login.id }, data: { password: await bcrypt.hash(next, 10), passwordChangedAt } });
  }
}
