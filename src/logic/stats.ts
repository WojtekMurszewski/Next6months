import { addDays, addMonths, monthDays, monthOf, weekStartOf } from './dates';
import { dayStatus, isActiveOn, isDone, isMarked, isPlannedOn, plannedHabits } from './habits';
import type { AppData, DateStr, Day, Days, Habit, MonthStr, WeeklyGoal } from './types';
import { weekProgress } from './weekly';

/** 'open' = today, not marked yet; 'off' = nothing planned, or in the future. */
export type CellState = 'done' | 'missed' | 'open' | 'off';

export function cellState(habit: Habit, days: Days, date: DateStr, today: DateStr): CellState {
  if (date > today || !isPlannedOn(habit, date)) return 'off';
  if (isDone(days, habit.id, date)) return 'done';
  return date === today && !isMarked(days, habit.id, date) ? 'open' : 'missed';
}

/** The future never counts; today only once everything planned is marked. */
const isCounted = (habits: Habit[], days: Days, date: DateStr, today: DateStr) =>
  date < today || (date === today && dayStatus(habits, days, date) !== 'open');

/**
 * Share of planned habits that were done, 0–1, or null if nothing was planned.
 * Future days never count; today counts only once everything planned is marked.
 */
export function completion(
  habits: Habit[],
  days: Days,
  dates: DateStr[],
  today: DateStr,
): number | null {
  let planned = 0;
  let done = 0;
  for (const date of dates) {
    if (!isCounted(habits, days, date, today)) continue;
    const onDate = plannedHabits(habits, date);
    planned += onDate.length;
    done += onDate.filter((h) => isDone(days, h.id, date)).length;
  }
  return planned === 0 ? null : done / planned;
}

/**
 * Share of the habits planned for one day that were done, 0–1. Today shows how it is right now.
 * Null in the future and with nothing planned.
 */
export function dayResult(habits: Habit[], days: Days, date: DateStr, today: DateStr): number | null {
  const planned = date > today ? [] : plannedHabits(habits, date);
  return planned.length === 0 ? null : planned.filter((h) => isDone(days, h.id, date)).length / planned.length;
}

/** Mondays of the weeks of a month; a week belongs to the month of its Thursday. */
export function monthWeeks(month: MonthStr): DateStr[] {
  return monthDays(month).map((d) => addDays(d, -3)).filter((d) => weekStartOf(d) === d);
}

const isWeekCounted = (goals: WeeklyGoal[], days: Days, week: DateStr, today: DateStr) => {
  if (weekStartOf(today) !== week) return week < today;
  const { done, target } = weekProgress(goals, days, week);
  return done >= target;
};

/** Like completion(), in weeks: the current one counts only once all its goals are reached. */
export function weeklyCompletion(
  goals: WeeklyGoal[],
  days: Days,
  weeks: DateStr[],
  today: DateStr,
): number | null {
  let done = 0;
  let target = 0;
  for (const week of weeks) {
    if (!isWeekCounted(goals, days, week, today)) continue;
    const progress = weekProgress(goals, days, week);
    done += progress.done;
    target += progress.target;
  }
  return target === 0 ? null : done / target;
}

export interface MonthResult {
  ratio: number | null;
  /** Difference from the previous month in percentage points, or null without anything to compare. */
  change: number | null;
  /** Set in an unfinished month: only so many first days or weeks of the previous one were compared. */
  comparedFirst: number | null;
}

/**
 * Compares shown, i.e. rounded, numbers, so that they add up on the screen. An unfinished month is
 * compared with as many first days or weeks of the previous one.
 */
function compare(
  current: string[],
  previous: string[],
  counts: (date: string) => boolean,
  ratioOf: (dates: string[]) => number | null,
): MonthResult {
  const counted = current.filter(counts).length;
  const isWhole = counted === current.length;
  const ratio = ratioOf(current);
  const before = ratioOf(isWhole ? previous : previous.slice(0, counted));
  return {
    ratio,
    change: ratio === null || before === null ? null : Math.round(ratio * 100) - Math.round(before * 100),
    comparedFirst: isWhole ? null : counted,
  };
}

export const habitMonth = (habits: Habit[], days: Days, month: MonthStr, today: DateStr): MonthResult =>
  compare(
    monthDays(month),
    monthDays(addMonths(month, -1)),
    (d) => isCounted(habits, days, d, today),
    (dates) => completion(habits, days, dates, today),
  );

export const weeklyMonth = (goals: WeeklyGoal[], days: Days, month: MonthStr, today: DateStr): MonthResult =>
  compare(
    monthWeeks(month),
    monthWeeks(addMonths(month, -1)),
    (w) => isWeekCounted(goals, days, w, today),
    (weeks) => weeklyCompletion(goals, days, weeks, today),
  );

/**
 * Streaks of days with every planned habit done. Pass one habit for its own streak.
 * Days with nothing planned, and today with something not marked yet, are skipped.
 * With a range only its days are looked at.
 */
export function streaks(habits: Habit[], days: Days, today: DateStr, range?: { from: DateStr; to: DateStr }) {
  let current = 0;
  let longest = 0;
  const first = habits.map((h) => h.activeFrom).sort()[0];
  if (!first) return { current, longest };
  const start = range && range.from > first ? range.from : first;
  const end = range && range.to < today ? range.to : today;
  for (let date = start; date <= end; date = addDays(date, 1)) {
    const status = dayStatus(habits, days, date);
    if (status === 'all') longest = Math.max(longest, ++current);
    else if (status === 'settled' || (status === 'open' && date !== today)) current = 0;
  }
  return { current, longest };
}

const isFilled = (day: Day | undefined): boolean =>
  day !== undefined &&
  (Object.values(day.habits).includes(true) || Object.values(day.weekly).some((n) => n > 0) || day.note.trim() !== '');

/**
 * Days in a row on which anything was ticked or noted; failed habits alone do not count.
 * Skipped: an empty today
 * and empty days on which none of the active habits was planned.
 */
export function filledStreak(habits: Habit[], days: Days, today: DateStr): number {
  const first = Object.keys(days).filter((d) => isFilled(days[d])).sort()[0];
  if (!first) return 0;
  let count = 0;
  for (let date = today; date >= first; date = addDays(date, -1)) {
    if (isFilled(days[date])) count++;
    else if (date !== today) {
      const dayOff = habits.some((h) => isActiveOn(h, date)) && plannedHabits(habits, date).length === 0;
      if (!dayOff) break;
    }
  }
  return count;
}

/** The first month with anything in it: a habit, a weekly goal, a tick or a note. Never later than this month. */
export function firstMonth(data: AppData, today: DateStr): MonthStr {
  const dates = [
    ...data.habits.map((h) => h.activeFrom),
    // A week belongs to the month of its Thursday.
    ...data.weeklyGoals.map((g) => addDays(weekStartOf(g.activeFrom), 3)),
    ...[...data.yearGoals, ...data.monthGoals].flatMap((g) => g.entries.map((e) => e.date)),
    ...Object.keys(data.days).filter((d) => isFilled(data.days[d])),
  ];
  return monthOf(dates.reduce((a, b) => (b < a ? b : a), today));
}
