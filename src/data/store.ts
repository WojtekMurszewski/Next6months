import type { AppData, DateStr, Day, Habit, WeeklyGoal, YearGoal } from '../logic/types';

/** Where the data lives: in memory for guests, in Firestore for the owner. */
export interface DataStore {
  getData(): AppData;
  subscribe(listener: () => void): () => void;
  saveHabit(habit: Habit): void;
  saveWeeklyGoal(goal: WeeklyGoal): void;
  saveYearGoal(goal: YearGoal): void;
  saveDay(date: DateStr, day: Day): void;
  /** Deleting also removes the item's ticks from every day. */
  deleteHabit(id: string): void;
  deleteWeeklyGoal(id: string): void;
  deleteYearGoal(id: string): void;
}

/**
 * Starts with the time, so sorting by id keeps the order of creation.
 * crypto.randomUUID() is missing on plain http, i.e. when testing on a phone over Wi-Fi.
 */
export function newId(): string {
  const random = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');
  return Date.now().toString(36).padStart(9, '0') + random;
}
