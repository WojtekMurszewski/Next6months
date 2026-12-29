import { addDays, isEditable, weekdayOf } from './dates';
import { EMPTY_DAY, type DateStr, type Day, type Days, type Habit } from './types';

/** 'all' = everything done, 'settled' = everything marked, some as failed, 'open' = something not marked. */
export type DayStatus = 'all' | 'settled' | 'open' | 'unplanned';

export function scheduleOn(habit: Habit, date: DateStr): number[] {
  return habit.schedule.filter((s) => s.from <= date).at(-1)?.days ?? [];
}

export function isActiveOn(habit: Habit, date: DateStr): boolean {
  return habit.activeFrom <= date && (!habit.archivedFrom || date < habit.archivedFrom);
}

export function isPlannedOn(habit: Habit, date: DateStr): boolean {
  return isActiveOn(habit, date) && scheduleOn(habit, date).includes(weekdayOf(date));
}

export function plannedHabits(habits: Habit[], date: DateStr): Habit[] {
  return habits.filter((h) => isPlannedOn(h, date));
}

export function isDone(days: Days, habitId: string, date: DateStr): boolean {
  return days[date]?.habits[habitId] === true;
}

/** Marked either way, as done or failed. */
export function isMarked(days: Days, habitId: string, date: DateStr): boolean {
  return days[date]?.habits[habitId] !== undefined;
}

export function dayStatus(habits: Habit[], days: Days, date: DateStr): DayStatus {
  const planned = plannedHabits(habits, date);
  if (planned.length === 0) return 'unplanned';
  if (!planned.every((h) => isMarked(days, h.id, date))) return 'open';
  return planned.every((h) => isDone(days, h.id, date)) ? 'all' : 'settled';
}

export function createHabit(id: string, name: string, days: number[], start: DateStr): Habit {
  return { id, name, schedule: [{ from: start, days }], activeFrom: start };
}

/** Moves the first day. Days added at the beginning follow the oldest schedule. */
export function changeStart(habit: Habit, start: DateStr): Habit {
  const first = habit.schedule.filter((s) => s.from <= start).at(-1) ?? habit.schedule[0]!;
  return {
    ...habit,
    activeFrom: start,
    schedule: [{ ...first, from: start }, ...habit.schedule.filter((s) => s !== first && s.from > start)],
  };
}

/**
 * Applies from today on. If the habit is already marked today and the new schedule
 * skips today, it applies from tomorrow so that the mark is not lost.
 */
export function changeSchedule(
  habit: Habit,
  days: number[],
  today: DateStr,
  markedToday: boolean,
): Habit {
  const from = markedToday && !days.includes(weekdayOf(today)) ? addDays(today, 1) : today;
  return {
    ...habit,
    schedule: [...habit.schedule.filter((s) => s.from < from), { from, days }],
  };
}

/** Archives from today, or from tomorrow if the habit is already marked today. */
export function archiveHabit(habit: Habit, today: DateStr, markedToday: boolean): Habit {
  return { ...habit, archivedFrom: markedToday ? addDays(today, 1) : today };
}

/** Not marked, done, failed and not marked again. Returns the day unchanged when the date is in the future. */
export function cycleHabit(
  day: Day = EMPTY_DAY,
  habit: Habit,
  date: DateStr,
  today: DateStr,
): Day {
  if (!isEditable(date, today) || !isPlannedOn(habit, date)) return day;
  const { [habit.id]: mark, ...rest } = day.habits;
  if (mark === false) return { ...day, habits: rest };
  return { ...day, habits: { ...rest, [habit.id]: mark === undefined } };
}

/** Marks everything planned and not marked yet as failed. */
export function closeDay(day: Day = EMPTY_DAY, habits: Habit[], date: DateStr, today: DateStr): Day {
  if (!isEditable(date, today)) return day;
  const failed = plannedHabits(habits, date).map((h) => [h.id, false] as const);
  return { ...day, habits: { ...Object.fromEntries(failed), ...day.habits } };
}

export function setNote(
  day: Day = EMPTY_DAY,
  note: string,
  date: DateStr,
  today: DateStr,
): Day {
  return isEditable(date, today) ? { ...day, note } : day;
}
