import { addDays } from './dates';
import type { DateStr } from './types';

/** First and last day of a habit or weekly goal; an end of null means no end. */
export interface Period {
  start: DateStr;
  end: DateStr | null;
}

/** Earliest first day that can be chosen. */
export const MIN_START = '2000-01-01';

/** Last day of the item, or null when it has no end. */
export function endOf(item: { archivedFrom?: DateStr }): DateStr | null {
  return item.archivedFrom ? addDays(item.archivedFrom, -1) : null;
}

/** Null removes the end, which also brings an ended item back. */
export function changeEnd<T extends { archivedFrom?: DateStr }>(item: T, end: DateStr | null): T {
  const { archivedFrom: _old, ...rest } = item;
  return (end ? { ...rest, archivedFrom: addDays(end, 1) } : rest) as T;
}

/** Latest allowed first day: the first tick, so that no tick ends up before the start. Null without a limit. */
export function latestStart(tickDates: DateStr[]): DateStr | null {
  return tickDates.reduce<DateStr | null>((first, d) => (first === null || d < first ? d : first), null);
}

/** Earliest allowed last day: the first day, or the last tick if there is any. */
export function earliestEnd(tickDates: DateStr[], start: DateStr): DateStr {
  return tickDates.reduce((last, d) => (d > last ? d : last), start);
}
