import type { AppData, DateStr, Day, Goal, Habit, WeeklyGoal } from '../logic/types';

export type ListName = 'habits' | 'weeklyGoals' | 'yearGoals' | 'monthGoals';

/** Where a yearly or monthly goal is kept. */
export const listOfGoal = (goal: Goal) => ('month' in goal ? 'monthGoals' : 'yearGoals');

/** Where the data lives: in memory for guests, in Firestore for the owner. */
export interface DataStore {
  /** Guests get extra hints on how to use the app. */
  readonly isGuest: boolean;
  getData(): AppData;
  subscribe(listener: () => void): () => void;
  saveHabit(habit: Habit): void;
  saveWeeklyGoal(goal: WeeklyGoal): void;
  saveGoal(goal: Goal): void;
  saveDay(date: DateStr, day: Day): void;
  /** Positions by item id, see reorder() in logic/order.ts. */
  saveOrder(list: ListName, positions: Record<string, number>): void;
  savePalette(colors: string[]): void;
  saveAccent(color: string): void;
  /** Deleting also removes the item's ticks from every day. */
  deleteHabit(id: string): void;
  deleteWeeklyGoal(id: string): void;
  deleteGoal(goal: Goal): void;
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
