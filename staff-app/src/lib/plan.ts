import type { Translate } from './prefs';
import { daysBetween, shiftHours, today } from './time';
import type { Day } from './types';
import { LEAVE } from './words';

/** The two lines for a planned day: the hours, and the shift's name. */
export const planText = (t: Translate, d: Day): [string, string] => {
  if (d.leave) return [t('On leave'), t(LEAVE[d.leave] || d.leave)];
  if (d.off || !d.shift) return [t(d.off ? 'Day off' : 'No shift'), t(d.off ? 'Rest day' : 'Not planned yet')];
  return [shiftHours(d.shift).replace(/ to /g, ` ${t('to')} `), d.shift.name];
};

/** HR moved this day in the last week. */
export const isChanged = (d: Day) => Boolean(d.changedAt && daysBetween(d.changedAt.slice(0, 10), today()) <= 7);
