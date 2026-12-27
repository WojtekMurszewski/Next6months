import { addDays, isEditable, weekdayOf } from './dates';
import { EMPTY_DAY, type DateStr, type Day, type Days, type Habit } from './types';

export type DayStatus = 'all' | 'partial' | 'none' | 'unplanned';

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

export function dayStatus(habits: Habit[], days: Days, date: DateStr): DayStatus {
  const planned = plannedHabits(habits, date);
  if (planned.length === 0) return 'unplanned';
  const done = planned.filter((h) => isDone(days, h.id, date)).length;
  if (done === 0) return 'none';
  return done === planned.length ? 'all' : 'partial';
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
 * Applies from today on. If the habit is already ticked today and the new schedule
 * skips today, it applies from tomorrow so that the tick is not lost.
 */
export function changeSchedule(
  habit: Habit,
  days: number[],
  today: DateStr,
  doneToday: boolean,
): Habit {
  const from = doneToday && !days.includes(weekdayOf(today)) ? addDays(today, 1) : today;
  return {
    ...habit,
    schedule: [...habit.schedule.filter((s) => s.from < from), { from, days }],
  };
}

/** Archives from today, or from tomorrow if the habit is already ticked today. */
export function archiveHabit(habit: Habit, today: DateStr, doneToday: boolean): Habit {
  return { ...habit, archivedFrom: doneToday ? addDays(today, 1) : today };
}

/** Returns the day unchanged when the date is in the future. */
export function toggleHabit(
  day: Day = EMPTY_DAY,
  habit: Habit,
  date: DateStr,
  today: DateStr,
): Day {
  if (!isEditable(date, today) || !isPlannedOn(habit, date)) return day;
  const { [habit.id]: done, ...rest } = day.habits;
  return { ...day, habits: done ? rest : { ...rest, [habit.id]: true } };
}

export function setNote(
  day: Day = EMPTY_DAY,
  note: string,
  date: DateStr,
  today: DateStr,
): Day {
  return isEditable(date, today) ? { ...day, note } : day;
}
