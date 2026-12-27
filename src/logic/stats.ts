import { addDays } from './dates';
import { dayStatus, isDone, plannedHabits } from './habits';
import type { DateStr, Days, Habit } from './types';

/**
 * Share of planned habits that were done, 0–1, or null if nothing was planned.
 * Future days never count; today counts only once everything planned is done.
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
    if (date === today && dayStatus(habits, days, date) !== 'all') continue;
    const onDate = plannedHabits(habits, date);
    planned += onDate.length;
    done += onDate.filter((h) => isDone(days, h.id, date)).length;
  }
  return planned === 0 ? null : done / planned;
}

/**
 * Streaks of days with every planned habit done. Pass one habit for its own streak.
 * Days with nothing planned, and an unfinished today, are skipped.
 */
export function streaks(habits: Habit[], days: Days, today: DateStr) {
  let current = 0;
  let longest = 0;
  const first = habits.map((h) => h.activeFrom).sort()[0];
  if (!first) return { current, longest };
  for (let date = first; date <= today; date = addDays(date, 1)) {
    const status = dayStatus(habits, days, date);
    if (status === 'all') longest = Math.max(longest, ++current);
    else if (status !== 'unplanned' && date !== today) current = 0;
  }
  return { current, longest };
}
