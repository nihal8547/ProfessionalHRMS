import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';
import { RealtimeService } from './realtime.service';

export type NewsKind = 'SCHEDULE' | 'REQUEST' | 'PAYSLIP' | 'LETTER' | 'PAPER' | 'REVIEW';
export type RequestKind = 'LEAVE' | 'LOAN' | 'EXPENSE' | 'OVERTIME' | 'LETTER' | 'TIMEFIX';

type News = { employeeId: string; kind: NewsKind; title: string; body: string; refId?: string };

export const shortDate = (date: Date) => date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const hoursText = (hours: unknown) => {
  const minutes = Math.round(Number(hours) * 60);
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
};
const qar = (value: unknown) => `${Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 })} QAR`;

const SUBJECT: Record<RequestKind, string> = {
  LEAVE: 'Leave', LOAN: 'Loan', EXPENSE: 'Expense', OVERTIME: 'Overtime', LETTER: 'Letter', TIMEFIX: 'Time fix'
};
const ANSWER: Record<string, string> = {
  APPROVED: 'approved', ACTIVE: 'approved', REJECTED: 'declined', PAID: 'paid', CANCELLED: 'cancelled', READY: 'ready'
};

const about = (kind: RequestKind, r: any) => {
  if (kind === 'LEAVE') return `${shortDate(r.startDate)} to ${shortDate(r.endDate)}`;
  if (kind === 'LOAN') return `${r.type}, ${qar(r.totalAmount)}`;
  if (kind === 'EXPENSE') return `${r.category}, ${qar(r.amount)}`;
  if (kind === 'OVERTIME') return `${hoursText(r.hours)} on ${shortDate(r.date)}`;
  if (kind === 'TIMEFIX') return shortDate(r.date);
  return r.addressee;
};

/** What the staff app shows under "News for you". A failure here must never undo the change it reports. */
export class StaffNewsService {
  public static async add(news: News | News[]) {
    const list = [news].flat();
    if (list.length === 0) return;
    try {
      await prisma.staffNews.createMany({ data: list });
    } catch (error) {
      logger.error('[StaffNews] Could not save news', error);
    }
  }

  /** Tells the person that HR answered, but only when the answer really changed. */
  public static async requestAnswered(kind: RequestKind, oldStatus: string, record: any) {
    const word = ANSWER[record.status];
    if (!word || oldStatus === record.status) return;
    if (oldStatus === 'APPROVED' && record.status === 'ACTIVE') return;
    await this.add({
      employeeId: record.employeeId,
      kind: kind === 'LETTER' && record.status === 'READY' ? 'LETTER' : 'REQUEST',
      title: `${SUBJECT[kind]} ${word}`,
      body: about(kind, record),
      refId: record.id
    });
  }

  /** Makes open HRMS pages of this company load their lists again. `entity` is the page's query key. */
  public static webChanged(companyId: string, entity: string) {
    for (const key of [entity, 'pending-approvals', 'pending-approvals-count', 'pending-approvals-dashboard']) {
      RealtimeService.emitToCompany(companyId, 'data:changed', { entity: key });
    }
  }
}
