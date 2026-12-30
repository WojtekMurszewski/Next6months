import type { DateStr, MonthStr } from './types';

/** How many days before today can be changed without confirmation. */
export const FREE_PAST_DAYS = 1;

const pad = (n: number, width = 2) => String(n).padStart(width, '0');

/** Uses local date parts; toISOString() would give the UTC day. */
export function toDateStr(d: Date): DateStr {
  return `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Noon, so that DST changes never move the result to another day. */
export function parseDate(date: DateStr): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y!, m! - 1, d!, 12);
}

export function isValidDate(date: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && toDateStr(parseDate(date)) === date;
}

export function addDays(date: DateStr, n: number): DateStr {
  const d = parseDate(date);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

/** 0 = Monday … 6 = Sunday. */
export function weekdayOf(date: DateStr): number {
  return (parseDate(date).getDay() + 6) % 7;
}

export function weekStartOf(date: DateStr): DateStr {
  return addDays(date, -weekdayOf(date));
}

export function weekDays(weekStart: DateStr): DateStr[] {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
}

export function monthOf(date: DateStr): MonthStr {
  return date.slice(0, 7);
}

export function yearOf(date: DateStr): number {
  return Number(date.slice(0, 4));
}

/** How many weeks later the second week is; both given by their Mondays. */
export function weeksBetween(from: DateStr, to: DateStr): number {
  return Math.round((parseDate(to).getTime() - parseDate(from).getTime()) / (7 * 24 * 60 * 60 * 1000));
}

/** How many months later the second one is. */
export function monthsBetween(from: MonthStr, to: MonthStr): number {
  const count = (m: MonthStr) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5));
  return count(to) - count(from);
}

export function addMonths(month: MonthStr, n: number): MonthStr {
  const [y, m] = month.split('-').map(Number);
  return monthOf(toDateStr(new Date(y!, m! - 1 + n, 1, 12)));
}

export function monthDays(month: MonthStr): DateStr[] {
  const [y, m] = month.split('-').map(Number);
  const count = new Date(y!, m!, 0, 12).getDate();
  return Array.from({ length: count }, (_, i) => `${month}-${pad(i + 1)}`);
}

/** Every past day and today; the future is always locked. */
export function isEditable(date: DateStr, today: DateStr): boolean {
  return date <= today;
}

/** Older days can be changed too, but only after the user confirms. */
export function needsConfirmation(date: DateStr, today: DateStr): boolean {
  return date < addDays(today, -FREE_PAST_DAYS);
}
