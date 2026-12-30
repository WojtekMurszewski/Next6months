import { addMonths, isValidDate, monthDays, monthOf, yearOf } from './dates';
import type { DateStr, Goal, GoalEntry, MonthGoal, MonthStr, YearGoal } from './types';

export const MAX_TARGET = 100;
/** Up to this many repetitions are shown as separate boxes. */
export const MAX_BOXES = 12;
/** How far ahead goals can be planned. */
const YEARS_AHEAD = 5;
const MONTHS_AHEAD = 12;

/** "2026" of a yearly goal, "2026-12" of a monthly one. */
export type GoalPeriod = string;

export const periodOfGoal = (goal: Goal): GoalPeriod => ('month' in goal ? goal.month : String(goal.year));

const firstDayOf = (period: GoalPeriod): DateStr => (period.length === 4 ? `${period}-01-01` : `${period}-01`);

const lastDayOf = (period: GoalPeriod): DateStr =>
  period.length === 4 ? `${period}-12-31` : monthDays(period).at(-1)!;

/** Any date within the goal's period, but not later than today. */
export function isValidEntryDate(date: string, period: GoalPeriod, today: DateStr): boolean {
  return isValidDate(date) && date.startsWith(`${period}-`) && date <= today;
}

export function isCompleted(goal: Goal): boolean {
  return goal.entries.length >= goal.target;
}

/** Range for the date picker, or null while the goal's period has not started. */
export function entryDateRange(period: GoalPeriod, today: DateStr) {
  const min = firstDayOf(period);
  if (today < min) return null;
  const end = lastDayOf(period);
  return { min, max: today < end ? today : end };
}

/** A tick to be filled in and saved, dated today or on the last day of a past period. */
export function newEntry(goal: Goal, id: string, today: DateStr): GoalEntry | null {
  const range = entryDateRange(periodOfGoal(goal), today);
  return range && !isCompleted(goal) ? { id, date: range.max } : null;
}

/** Adds the entry, or replaces the one with the same id. Never goes above the target. */
export function saveEntry<T extends Goal>(goal: T, entry: GoalEntry, today: DateStr): T {
  const exists = goal.entries.some((e) => e.id === entry.id);
  if (!isValidEntryDate(entry.date, periodOfGoal(goal), today) || (!exists && isCompleted(goal))) return goal;
  const note = entry.note?.trim();
  // The database does not accept undefined, so an empty note is left out.
  const saved: GoalEntry = { id: entry.id, date: entry.date, ...(note && { note }) };
  return {
    ...goal,
    entries: sortEntries(
      exists ? goal.entries.map((e) => (e.id === entry.id ? saved : e)) : [...goal.entries, saved],
    ),
  };
}

export function removeEntry<T extends Goal>(goal: T, entryId: string): T {
  return { ...goal, entries: goal.entries.filter((e) => e.id !== entryId) };
}

/** The target stays within 1–100 and never drops below the ticks already made. */
export function clampTarget(target: number, entryCount = 0): number {
  const whole = Number.isFinite(target) ? Math.round(target) : 1;
  return Math.min(MAX_TARGET, Math.max(1, entryCount, whole));
}

/** Years that can be opened: from the first one with goals to a few years ahead. */
export function yearRange(goals: YearGoal[], today: DateStr): { min: number; max: number } {
  const current = yearOf(today);
  const years = goals.map((g) => g.year);
  return { min: Math.min(current, ...years), max: Math.max(current + YEARS_AHEAD, ...years) };
}

/** Months that can be opened: from the first one with goals to a year ahead. */
export function monthRange(goals: MonthGoal[], today: DateStr): { min: MonthStr; max: MonthStr } {
  const current = monthOf(today);
  const months = [current, addMonths(current, MONTHS_AHEAD), ...goals.map((g) => g.month)].sort();
  return { min: months[0]!, max: months.at(-1)! };
}

function sortEntries(entries: GoalEntry[]) {
  return [...entries].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}
