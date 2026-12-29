import { addDays, parseDate, yearOf } from '../logic/dates';
import type { DateStr, MonthStr } from '../logic/types';

export const WEEKDAYS = ['pn', 'wt', 'śr', 'cz', 'pt', 'sb', 'nd'];
export const WEEKDAYS_LONG = [
  'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela',
];

const format = (date: DateStr, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('pl-PL', options).format(parseDate(date));

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const dayNumber = (date: DateStr) => Number(date.slice(8));

/** "24.12" */
export const shortDate = (date: DateStr) => `${dayNumber(date)}.${date.slice(5, 7)}`;

/** "24 grudnia 2026" */
export const longDate = (date: DateStr) =>
  format(date, { day: 'numeric', month: 'long', year: 'numeric' });

/** "24 gru 2026" */
export const mediumDate = (date: DateStr) =>
  format(date, { day: 'numeric', month: 'short', year: 'numeric' });

/** "Czwartek, 24 grudnia" */
export const dayTitle = (date: DateStr) =>
  capitalize(format(date, { weekday: 'long', day: 'numeric', month: 'long' }));

/** "Grudzień" */
export const monthName = (month: MonthStr) => capitalize(format(`${month}-01`, { month: 'long' }));

/** "Grudzień 2026" */
export const monthTitle = (month: MonthStr) =>
  capitalize(format(`${month}-01`, { month: 'long', year: 'numeric' }));

/** "21–27 grudnia" or "28 grudnia – 3 stycznia 2027" */
export function weekTitle(weekStart: DateStr): string {
  const end = addDays(weekStart, 6);
  const dayMonth = (d: DateStr) => format(d, { day: 'numeric', month: 'long' });
  if (weekStart.slice(0, 7) === end.slice(0, 7)) return `${dayNumber(weekStart)}–${dayMonth(end)}`;
  const year = yearOf(weekStart) === yearOf(end) ? '' : ` ${yearOf(end)}`;
  return `${dayMonth(weekStart)} – ${dayMonth(end)}${year}`;
}

/** "21–27.12" or "28.12–3.01" */
export function weekRange(weekStart: DateStr): string {
  const end = addDays(weekStart, 6);
  const sameMonth = weekStart.slice(0, 7) === end.slice(0, 7);
  return `${sameMonth ? dayNumber(weekStart) : shortDate(weekStart)}–${shortDate(end)}`;
}

export const percent = (ratio: number) => `${Math.round(ratio * 100)}%`;

/** "gru" */
export const monthShort = (month: MonthStr) => format(`${month}-01`, { month: 'short' }).replace('.', '');

/** "1 dzień", "5 dni" */
export const daysText = (count: number) => `${count} ${count === 1 ? 'dzień' : 'dni'}`;

/** "O 5 pkt proc. lepiej niż w poprzednim miesiącu (dni 1–28)" */
export function changeText(change: number, comparedFirst: number | null, unit: 'day' | 'week'): string {
  const part = comparedFirst === null ? ''
    : comparedFirst === 1 ? ` (pierwszy ${unit === 'day' ? 'dzień' : 'tydzień'})`
    : ` (${unit === 'day' ? 'dni' : 'tygodnie'}\u00a01–${comparedFirst})`;
  if (change === 0) return `Tak samo jak w poprzednim miesiącu${part}`;
  return `O ${Math.abs(change)} pkt proc. ${change > 0 ? 'lepiej' : 'gorzej'} niż w poprzednim miesiącu${part}`;
}
