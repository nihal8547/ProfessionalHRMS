/** Qatar has no daylight saving, so its clock is always UTC+3. */
const OFFSET_MS = 3 * 60 * 60 * 1000;

/** The Qatar calendar day of a moment, as the UTC midnight that `@db.Date` columns hold. */
export const qatarDay = (at: Date = new Date()): Date => {
  const day = new Date(at.getTime() + OFFSET_MS);
  day.setUTCHours(0, 0, 0, 0);
  return day;
};

/** Minutes since midnight on the Qatar clock. */
export const qatarMinutes = (at: Date): number => {
  const local = new Date(at.getTime() + OFFSET_MS);
  return local.getUTCHours() * 60 + local.getUTCMinutes();
};

/** "08:02" on the Qatar clock. */
export const qatarClock = (at: Date): string => new Date(at.getTime() + OFFSET_MS).toISOString().slice(11, 16);

/**
 * Punch devices send the time on their wall clock without a zone, and `new Date(...)` reads it in the
 * server's zone. This reads the same wall clock as Qatar time, whatever zone the server runs in.
 */
export const fromDeviceClock = (parsed: Date): Date => new Date(
  Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), parsed.getHours(), parsed.getMinutes(), parsed.getSeconds()) - OFFSET_MS
);

/** The moment a Qatar clock shows "08:02" on a calendar day that is given as its UTC midnight. */
export const fromQatarClock = (day: Date, clock: string): Date => {
  const [hours, minutes] = clock.split(':').map(Number);
  return new Date(day.getTime() + (hours * 60 + minutes) * 60000 - OFFSET_MS);
};
