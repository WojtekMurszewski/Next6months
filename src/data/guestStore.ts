import type { AppData } from '../logic/types';
import type { DataStore } from './store';

function upsert<T extends { id: string }>(items: T[], item: T): T[] {
  return items.some((i) => i.id === item.id)
    ? items.map((i) => (i.id === item.id ? item : i))
    : [...items, item];
}

/** Memory only: everything is gone after a reload. */
export function createGuestStore(initial: AppData): DataStore {
  let data = initial;
  const listeners = new Set<() => void>();
  const update = (change: Partial<AppData>) => {
    data = { ...data, ...change };
    listeners.forEach((l) => l());
  };
  return {
    getData: () => data,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    saveHabit: (habit) => update({ habits: upsert(data.habits, habit) }),
    saveWeeklyGoal: (goal) => update({ weeklyGoals: upsert(data.weeklyGoals, goal) }),
    saveYearGoal: (goal) => update({ yearGoals: upsert(data.yearGoals, goal) }),
    saveDay: (date, day) => update({ days: { ...data.days, [date]: day } }),
  };
}
