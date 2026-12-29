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

export interface WeeklyTick {
  date: DateStr;
  /** Position among the goal's ticks on that day. */
  index: number;
  note: string;
}

/** Notes of all ticks of a goal on one day, so also their number. */
const notesOn = (day: Day | undefined, goalId: string): string[] =>
  Array.from({ length: day?.weekly[goalId] ?? 0 }, (_, i) => day?.weeklyNotes?.[goalId]?.[i] ?? '');

export function ticksInWeek(days: Days, goalId: string, weekStart: DateStr): WeeklyTick[] {
  return weekDays(weekStart).flatMap((date) =>
    notesOn(days[date], goalId).map((note, index) => ({ date, index, note })),
  );
}

/** Dates that can be chosen for a tick in this week, or null in a future week. */
export function tickRange(weekStart: DateStr, today: DateStr) {
  if (today < weekStart) return null;
  const end = addDays(weekStart, 6);
  return { min: weekStart, max: today < end ? today : end };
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
  start: DateStr,
): WeeklyGoal {
  return { id, name, targets: [{ from: weekStartOf(start), target }], activeFrom: start };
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

function withNotes(day: Day, goalId: string, notes: string[]): Day {
  const { [goalId]: _count, ...weekly } = day.weekly;
  const { [goalId]: _notes, ...weeklyNotes } = day.weeklyNotes ?? {};
  if (notes.length > 0) weekly[goalId] = notes.length;
  if (notes.some((n) => n !== '')) weeklyNotes[goalId] = notes;
  const { weeklyNotes: _all, ...rest } = day;
  return { ...rest, weekly, ...(Object.keys(weeklyNotes).length > 0 && { weeklyNotes }) };
}

/**
 * Adds a tick, or changes the given one, also to another date. Returns only the changed days;
 * none when the new date is in the future or outside of the goal's weeks.
 */
export function saveTick(
  days: Days,
  goal: WeeklyGoal,
  tick: WeeklyTick | null,
  date: DateStr,
  note: string,
  today: DateStr,
): Days {
  if (!isEditable(date, today) || !isActiveInWeek(goal, weekStartOf(date))) return {};
  const day = days[date] ?? EMPTY_DAY;
  const notes = notesOn(day, goal.id);
  if (tick?.date === date) return { [date]: withNotes(day, goal.id, notes.map((n, i) => (i === tick.index ? note.trim() : n))) };
  return {
    ...(tick && removeTick(days, goal, tick)),
    [date]: withNotes(day, goal.id, [...notes, note.trim()]),
  };
}

/** Returns the changed day. */
export function removeTick(days: Days, goal: WeeklyGoal, tick: WeeklyTick): Days {
  const day = days[tick.date] ?? EMPTY_DAY;
  const notes = notesOn(day, goal.id).filter((_, i) => i !== tick.index);
  return { [tick.date]: withNotes(day, goal.id, notes) };
}
