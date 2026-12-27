import type { Day } from './types';

/** Every time in the app is the Qatar clock, also when the phone is set to another country. */
const OFFSET = 3 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;
export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const LONG_WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const two = (n: number) => String(n).padStart(2, '0');
const utc = (date: string) => new Date(`${date}T00:00:00.000Z`);

export const today = () => new Date(Date.now() + OFFSET).toISOString().slice(0, 10);
/** "06:56" for a moment. */
export const clock = (moment: string) => new Date(new Date(moment).getTime() + OFFSET).toISOString().slice(11, 16);
export const dayOf = (moment: string) => new Date(new Date(moment).getTime() + OFFSET).toISOString().slice(0, 10);
/** The moment of a Qatar clock time on a day. */
export const momentOf = (date: string, time: string) => new Date(new Date(`${date}T${time}:00.000Z`).getTime() - OFFSET);
export const plusDays = (date: string, days: number) => new Date(utc(date).getTime() + days * DAY).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => Math.round((utc(to).getTime() - utc(from).getTime()) / DAY);
export const weekday = (date: string) => utc(date).getUTCDay();
export const weekStart = (date: string) => plusDays(date, -weekday(date));
export const dayNumber = (date: string) => Number(date.slice(8));
export const monthOf = (date: string) => date.slice(0, 7);
export const plusMonths = (month: string, by: number) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
};
export const monthEnd = (month: string) => plusDays(`${plusMonths(month, 1)}-01`, -1);

/** "8h 06m" */
export const hours = (minutes: number) => `${Math.floor(minutes / 60)}h ${two(minutes % 60)}m`;
/** "08:06", for tables */
export const table = (minutes: number) => `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;
export const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

export const totals = (days: Day[]) => {
  const came = days.filter((d) => d.in);
  const closed = came.filter((d) => !d.open && d.worked > 0);
  const worked = days.reduce((sum, d) => sum + d.worked, 0);
  const extra = days.reduce((sum, d) => sum + d.extra, 0);
  return {
    worked, extra, normal: worked - extra,
    days: came.length,
    late: came.filter((d) => d.late).length,
    onTime: came.filter((d) => !d.late).length,
    leave: days.filter((d) => d.leave && !d.in).length,
    holiday: days.filter((d) => d.holiday).length,
    // Leave days are not days to work, so they do not count as planned.
    planned: days.reduce((sum, d) => sum + (d.shift && !d.off && !d.leave && !d.holiday ? d.shift.minutes : 0), 0),
    average: closed.length ? Math.round(closed.reduce((sum, d) => sum + d.worked, 0) / closed.length) : 0,
    longest: closed.reduce<Day | null>((best, d) => (!best || d.worked > best.worked ? d : best), null)
  };
};

/** Splits days into Sunday-to-Saturday weeks, in order. */
export const weeks = (days: Day[]) => {
  const map = new Map<string, Day[]>();
  for (const day of days) {
    const start = weekStart(day.date);
    map.set(start, [...(map.get(start) || []), day]);
  }
  return [...map.values()];
};

export const shiftHours = (s: NonNullable<Day['shift']>) => (s.splitStart && s.splitEnd ? `${s.start} to ${s.end}, ${s.splitStart} to ${s.splitEnd}` : `${s.start} to ${s.end}`);
export const shiftEnd = (s: NonNullable<Day['shift']>) => s.splitEnd || s.end;
