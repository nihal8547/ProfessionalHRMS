import { dayNumber, dayOf, LONG_WEEKDAYS, MONTHS, weekday, WEEKDAYS } from './time';
import type { Translate } from './prefs';
import type { Request } from './types';

/** "Wed 23 December" */
export const shortDay = (t: Translate, date: string) => `${t(WEEKDAYS[weekday(date)])} ${dayMonth(t, date)}`;
export const longDay = (t: Translate, date: string) => `${t(LONG_WEEKDAYS[weekday(date)])}, ${dayMonth(t, date)}`;
export const dayMonth = (t: Translate, date: string) => `${dayNumber(date)} ${t(MONTHS[Number(date.slice(5, 7)) - 1])}`;
export const fullDate = (t: Translate, date: string) => `${dayMonth(t, date)} ${date.slice(0, 4)}`;
export const monthName = (t: Translate, month: string) => `${t(MONTHS[Number(month.slice(5, 7)) - 1])} ${month.slice(0, 4)}`;
export const range = (t: Translate, from: string, to: string) => (from === to ? dayMonth(t, from)
  : from.slice(0, 7) === to.slice(0, 7) ? t('{a} to {b}', { a: dayNumber(from), b: dayMonth(t, to) })
    : t('{a} to {b}', { a: dayMonth(t, from), b: dayMonth(t, to) }));

export const money = (amount: number) => amount.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 });
export const number = (value: number) => String(Number(value.toFixed(1)));

export const LEAVE: Record<string, string> = { ANNUAL: 'Annual', SICK: 'Sick', UNPAID: 'Unpaid', HAJJ: 'Hajj', MATERNITY: 'Maternity', ABSENCE: 'Absence' };
export const PAPER: Record<string, string> = {
  QID: 'Qatar ID', PASSPORT: 'Passport', HEALTH_CARD: 'Health card', DRIVING_LICENSE: 'Driving licence', VISA: 'Visa', OTHER: 'Other paper'
};
export const LETTER: Record<string, string> = {
  SALARY_CERTIFICATE: 'Salary certificate', EXPERIENCE_CERT: 'Experience certificate', NOC_DRIVING: 'No objection, driving licence', NOC_VISA: 'No objection, visa'
};
export const STATE: Record<string, { word: string; tone: 'ok' | 'wait' | 'bad' | 'neutral' }> = {
  WAITING: { word: 'Waiting', tone: 'wait' }, APPROVED: { word: 'Approved', tone: 'ok' }, READY: { word: 'Ready', tone: 'ok' },
  PAID: { word: 'Paid', tone: 'ok' }, DECLINED: { word: 'Declined', tone: 'bad' }, CANCELLED: { word: 'Cancelled', tone: 'neutral' }
};
export const KIND_ICON = { LEAVE: 'plane', LOAN: 'chart', EXPENSE: 'cash', OVERTIME: 'clock', LETTER: 'doc', TIMEFIX: 'edit' } as const;

/** The two lines that name a request in a list. */
export const requestLines = (t: Translate, r: Request): [string, string] => {
  const sent = t('Sent {date}', { date: dayMonth(t, dayOf(r.sentAt)) });
  if (r.kind === 'LEAVE') return [t(r.days === 1 ? '{type} leave, {n} day' : '{type} leave, {n} days', { type: t(LEAVE[r.type!] || r.type!), n: number(r.days!) }), range(t, r.from!, r.to!)];
  if (r.kind === 'LOAN') return [`${t(r.type!)}, ${money(r.amount!)} QAR`, t('{n} months, {m} QAR each', { n: r.months!, m: money(r.monthly!) })];
  if (r.kind === 'EXPENSE') return [`${t(r.type!)}, ${money(r.amount!)} QAR`, dayMonth(t, r.from!)];
  if (r.kind === 'OVERTIME') return [`${t('Overtime')}, ${Math.floor(r.minutes! / 60)}h ${String(r.minutes! % 60).padStart(2, '0')}m`, dayMonth(t, r.from!)];
  if (r.kind === 'LETTER') return [t(r.type!), sent];
  return [`${t('Time fix')}, ${dayMonth(t, r.from!)}`, r.out ? t('{a} to {b}', { a: r.in!, b: r.out }) : t('In at {a}', { a: r.in! })];
};
