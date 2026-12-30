import { addMonths, monthDays } from './dates';
import {
  cellState, completion, monthWeeks, streaks, weeklyCompletion, type CellState,
} from './stats';
import type { AppData, DateStr, Goal, GoalEntry, Habit, MonthStr, WeeklyGoal } from './types';
import { isActiveInWeek, targetInWeek, ticksInWeek } from './weekly';

export type ReportKind = 'month' | 'quarter' | 'year';

/** From this many percent a habit or weekly goal counts as kept. */
export const KEPT_PERCENT = 80;

/** By the shown, i.e. rounded, number. */
export const isKept = (ratio: number) => Math.round(ratio * 100) >= KEPT_PERCENT;

export interface WeekResult {
  start: DateStr;
  done: number;
  /** null when the goal was not active, or the week is in the future. */
  target: number | null;
}

export interface MonthPart {
  month: MonthStr;
  ratio: number | null;
}

export interface HabitReport {
  habit: Habit;
  ratio: number;
  months: (MonthPart & { cells: CellState[] })[];
}

export interface WeeklyReport {
  goal: WeeklyGoal;
  ratio: number;
  weeks: WeekResult[];
  months: MonthPart[];
}

/** Of a yearly or monthly goal. */
export interface GoalReport {
  goal: Goal;
  /** Ticks up to the end of the period, not only those in it. */
  count: number;
  isCompleted: boolean;
  /** Ticks in the period, from the oldest. */
  entries: GoalEntry[];
}

export interface Report {
  kind: ReportKind;
  months: MonthStr[];
  /** The period is not over yet. */
  isPartial: boolean;
  habitRatio: number | null;
  weeklyRatio: number | null;
  /** Longest run of days with all habits done, within the period. */
  longestStreak: number;
  kept: { count: number; of: number };
  habits: HabitReport[];
  weekly: WeeklyReport[];
  yearGoals: GoalReport[];
  monthGoals: GoalReport[];
}

/** Months of the period that the given month is in. */
export function reportMonths(kind: ReportKind, month: MonthStr): MonthStr[] {
  if (kind === 'month') return [month];
  const length = kind === 'quarter' ? 3 : 12;
  const position = (Number(month.slice(5)) - 1) % length;
  return Array.from({ length }, (_, i) => addMonths(month, i - position));
}

export function weekResult(goal: WeeklyGoal, data: Pick<AppData, 'days'>, start: DateStr, today: DateStr): WeekResult {
  const isShown = start <= today && isActiveInWeek(goal, start);
  return {
    start,
    done: isShown ? ticksInWeek(data.days, goal.id, start).length : 0,
    target: isShown ? targetInWeek(goal, start) : null,
  };
}

/**
 * Everything in the report. Items without any result in the period are left out. Of all notes
 * only those of yearly and monthly goals are in it: the notes of days and of weekly ticks stay private.
 */
export function buildReport(data: AppData, kind: ReportKind, month: MonthStr, today: DateStr): Report {
  const { days } = data;
  const months = reportMonths(kind, month);
  const dates = months.flatMap(monthDays);
  const weeks = months.flatMap(monthWeeks);
  const range = { from: dates[0]!, to: dates.at(-1)! };

  const habits = data.habits.flatMap((habit): HabitReport[] => {
    const ratio = completion([habit], days, dates, today);
    if (ratio === null) return [];
    return [{
      habit,
      ratio,
      months: months.map((m) => ({
        month: m,
        ratio: completion([habit], days, monthDays(m), today),
        cells: monthDays(m).map((d) => cellState(habit, days, d, today)),
      })),
    }];
  });

  const weekly = data.weeklyGoals.flatMap((goal): WeeklyReport[] => {
    const ratio = weeklyCompletion([goal], days, weeks, today);
    if (ratio === null) return [];
    return [{
      goal,
      ratio,
      weeks: weeks.map((w) => weekResult(goal, data, w, today)),
      months: months.map((m) => ({ month: m, ratio: weeklyCompletion([goal], days, monthWeeks(m), today) })),
    }];
  });

  const goalReports = (goals: Goal[]) => goals
    .map((goal): GoalReport => {
      const entries = goal.entries
        .filter((e) => e.date >= range.from && e.date <= range.to)
        .sort((a, b) => a.date.localeCompare(b.date));
      const count = goal.entries.filter((e) => e.date <= range.to).length;
      return { goal, count, isCompleted: count >= goal.target, entries };
    })
    .filter((g) => g.entries.length > 0)
    .sort((a, b) => Number(b.isCompleted) - Number(a.isCompleted));

  const ratios = [...habits, ...weekly].map((item) => item.ratio);
  return {
    kind,
    months,
    isPartial: range.to >= today,
    habitRatio: completion(data.habits, days, dates, today),
    weeklyRatio: weeklyCompletion(data.weeklyGoals, days, weeks, today),
    longestStreak: streaks(data.habits, days, today, range).longest,
    kept: { count: ratios.filter(isKept).length, of: ratios.length },
    habits,
    weekly,
    yearGoals: goalReports(data.yearGoals),
    // In order of months within a quarter or year; the sorting above keeps it.
    monthGoals: goalReports([...data.monthGoals].sort((a, b) => a.month.localeCompare(b.month))),
  };
}
