import { isValidDate, yearOf } from './dates';
import type { DateStr, YearGoal } from './types';

export const MAX_YEAR_TARGET = 100;
/** Up to this many repetitions are shown as separate boxes. */
export const MAX_BOXES = 12;
const FIRST_YEARS = [2026, 2027];

/** Any date within the goal's year, but not later than today. */
export function isValidEntryDate(date: string, year: number, today: DateStr): boolean {
  return isValidDate(date) && yearOf(date) === year && date <= today;
}

export function isCompleted(goal: YearGoal): boolean {
  return goal.entries.length >= goal.target;
}

/** Range for the date picker, or null while the goal's year has not started. */
export function entryDateRange(year: number, today: DateStr) {
  const min = `${year}-01-01`;
  if (today < min) return null;
  const end = `${year}-12-31`;
  return { min, max: today < end ? today : end };
}

export function addEntry(goal: YearGoal, id: string, today: DateStr): YearGoal {
  const range = entryDateRange(goal.year, today);
  if (!range || goal.entries.length >= goal.target) return goal;
  return { ...goal, entries: sortEntries([...goal.entries, { id, date: range.max }]) };
}

export function changeEntryDate(
  goal: YearGoal,
  entryId: string,
  date: DateStr,
  today: DateStr,
): YearGoal {
  if (!isValidEntryDate(date, goal.year, today)) return goal;
  return {
    ...goal,
    entries: sortEntries(goal.entries.map((e) => (e.id === entryId ? { ...e, date } : e))),
  };
}

export function removeEntry(goal: YearGoal, entryId: string): YearGoal {
  return { ...goal, entries: goal.entries.filter((e) => e.id !== entryId) };
}

/** The target stays within 1–100 and never drops below the ticks already made. */
export function clampYearTarget(target: number, entryCount = 0): number {
  const whole = Number.isFinite(target) ? Math.round(target) : 1;
  return Math.min(MAX_YEAR_TARGET, Math.max(1, entryCount, whole));
}

export function availableYears(goals: YearGoal[], today: DateStr): number[] {
  return [...new Set([...FIRST_YEARS, yearOf(today), ...goals.map((g) => g.year)])].sort(
    (a, b) => a - b,
  );
}

function sortEntries(entries: YearGoal['entries']) {
  return [...entries].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}
