import { isValidDate, yearOf } from './dates';
import type { DateStr, YearGoal, YearGoalEntry } from './types';

export const MAX_YEAR_TARGET = 100;
/** Up to this many repetitions are shown as separate boxes. */
export const MAX_BOXES = 12;
/** How far ahead goals can be planned. */
const YEARS_AHEAD = 5;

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

/** A tick to be filled in and saved, dated today or on the last day of a past year. */
export function newEntry(goal: YearGoal, id: string, today: DateStr): YearGoalEntry | null {
  const range = entryDateRange(goal.year, today);
  return range && !isCompleted(goal) ? { id, date: range.max } : null;
}

/** Adds the entry, or replaces the one with the same id. Never goes above the target. */
export function saveEntry(goal: YearGoal, entry: YearGoalEntry, today: DateStr): YearGoal {
  const exists = goal.entries.some((e) => e.id === entry.id);
  if (!isValidEntryDate(entry.date, goal.year, today) || (!exists && isCompleted(goal))) return goal;
  const note = entry.note?.trim();
  // The database does not accept undefined, so an empty note is left out.
  const saved: YearGoalEntry = { id: entry.id, date: entry.date, ...(note && { note }) };
  return {
    ...goal,
    entries: sortEntries(
      exists ? goal.entries.map((e) => (e.id === entry.id ? saved : e)) : [...goal.entries, saved],
    ),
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

/** Years that can be opened: from the first one with goals to a few years ahead. */
export function yearRange(goals: YearGoal[], today: DateStr): { min: number; max: number } {
  const current = yearOf(today);
  const years = goals.map((g) => g.year);
  return { min: Math.min(current, ...years), max: Math.max(current + YEARS_AHEAD, ...years) };
}

function sortEntries(entries: YearGoal['entries']) {
  return [...entries].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}
