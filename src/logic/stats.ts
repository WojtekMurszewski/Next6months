import { addDays, monthOf, weekStartOf } from './dates';
import { dayStatus, isActiveOn, isDone, plannedHabits } from './habits';
import type { AppData, DateStr, Day, Days, Habit, MonthStr } from './types';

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
    if (date > today) continue;
    if (date === today && dayStatus(habits, days, date) === 'open') continue;
    const onDate = plannedHabits(habits, date);
    planned += onDate.length;
    done += onDate.filter((h) => isDone(days, h.id, date)).length;
  }
  return planned === 0 ? null : done / planned;
}

/**
 * Streaks of days with every planned habit done. Pass one habit for its own streak.
 * Days with nothing planned, and today with something not marked yet, are skipped.
 */
export function streaks(habits: Habit[], days: Days, today: DateStr) {
  let current = 0;
  let longest = 0;
  const first = habits.map((h) => h.activeFrom).sort()[0];
  if (!first) return { current, longest };
  for (let date = first; date <= today; date = addDays(date, 1)) {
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
    ...data.yearGoals.flatMap((g) => g.entries.map((e) => e.date)),
    ...Object.keys(data.days).filter((d) => isFilled(data.days[d])),
  ];
  return monthOf(dates.reduce((a, b) => (b < a ? b : a), today));
}
