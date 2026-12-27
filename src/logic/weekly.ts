import { addDays, isEditable, weekDays, weekStartOf } from './dates';
import { EMPTY_DAY, type DateStr, type Day, type Days, type WeeklyGoal } from './types';

export function isActiveInWeek(goal: WeeklyGoal, weekStart: DateStr): boolean {
  return (
    goal.activeFrom <= addDays(weekStart, 6) &&
    (!goal.archivedFrom || goal.archivedFrom > weekStart)
  );
}

export function targetInWeek(goal: WeeklyGoal, weekStart: DateStr): number {
  const end = addDays(weekStart, 6);
  return (goal.targets.filter((t) => t.from <= end).at(-1) ?? goal.targets[0])?.target ?? 1;
}

/** One date per tick, in order; the same date repeats for several ticks in a day. */
export function ticksInWeek(days: Days, goalId: string, weekStart: DateStr): DateStr[] {
  return weekDays(weekStart).flatMap((d) =>
    Array<DateStr>(days[d]?.weekly[goalId] ?? 0).fill(d),
  );
}

/** 0–1; extra ticks never raise it above 1. */
export function progress(done: number, target: number): number {
  return target <= 0 ? 0 : Math.min(done / target, 1);
}

/** Extra ticks in one goal do not make up for missing ones in another. */
export function weekProgress(goals: WeeklyGoal[], days: Days, weekStart: DateStr) {
  let done = 0;
  let target = 0;
  for (const goal of goals) {
    if (!isActiveInWeek(goal, weekStart)) continue;
    const goalTarget = targetInWeek(goal, weekStart);
    done += Math.min(ticksInWeek(days, goal.id, weekStart).length, goalTarget);
    target += goalTarget;
  }
  return { done, target, ratio: progress(done, target) };
}

export function createWeeklyGoal(
  id: string,
  name: string,
  target: number,
  today: DateStr,
): WeeklyGoal {
  return { id, name, targets: [{ from: weekStartOf(today), target }], activeFrom: today };
}

/** Applies to the whole current week and later ones. */
export function changeTarget(goal: WeeklyGoal, target: number, today: DateStr): WeeklyGoal {
  const from = weekStartOf(today);
  return { ...goal, targets: [...goal.targets.filter((t) => t.from < from), { from, target }] };
}

/** Archives from this week, or from next week if this one already has ticks. */
export function archiveWeeklyGoal(goal: WeeklyGoal, today: DateStr, days: Days): WeeklyGoal {
  const start = weekStartOf(today);
  const hasTicks = ticksInWeek(days, goal.id, start).length > 0;
  return { ...goal, archivedFrom: hasTicks ? addDays(start, 7) : start };
}

/** Returns the day unchanged when the date is outside the edit window. */
export function changeTicks(
  day: Day = EMPTY_DAY,
  goal: WeeklyGoal,
  delta: 1 | -1,
  date: DateStr,
  today: DateStr,
): Day {
  if (!isEditable(date, today) || !isActiveInWeek(goal, weekStartOf(date))) return day;
  const { [goal.id]: current = 0, ...rest } = day.weekly;
  const next = Math.max(0, current + delta);
  return { ...day, weekly: next === 0 ? rest : { ...rest, [goal.id]: next } };
}
