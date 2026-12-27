import type { AppData, DateStr, Day, Habit, WeeklyGoal, YearGoal } from '../logic/types';

/** Where the data lives. Guest mode keeps it in memory; stage 2 adds Firestore. */
export interface DataStore {
  getData(): AppData;
  subscribe(listener: () => void): () => void;
  saveHabit(habit: Habit): void;
  saveWeeklyGoal(goal: WeeklyGoal): void;
  saveYearGoal(goal: YearGoal): void;
  saveDay(date: DateStr, day: Day): void;
}

/** crypto.randomUUID() is missing on plain http, i.e. when testing on a phone over Wi-Fi. */
export function newId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');
}
