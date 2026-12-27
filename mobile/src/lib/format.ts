const QATAR = 'Asia/Qatar';

export const money = (value: unknown) =>
  Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });

/** Clock time in Qatar, such as 06:58. */
export const clockTime = (value: string | Date) =>
  new Date(value).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: QATAR });

export const qatarDate = (value: Date) => value.toLocaleDateString('en-CA', { timeZone: QATAR });

export const longDay = (value: Date) =>
  value.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: QATAR });

/** Dates without a time come from the server as UTC midnight. */
export const shortDate = (value: string) =>
  new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export const fullDate = (value: string) =>
  new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export const monthName = (batch?: { month?: number; year?: number } | null) =>
  batch?.month
    ? new Date(Date.UTC(batch.year || 2000, batch.month - 1, 1)).toLocaleDateString('en-GB', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : 'Payslip';

export const days = (count: number) => `${count} ${count === 1 ? 'day' : 'days'}`;

export const errorText = (err: any, fallback: string) =>
  err?.response?.data?.message || (err?.response ? fallback : 'No connection. Check your internet and try again.');
