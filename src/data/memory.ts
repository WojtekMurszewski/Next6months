import type { AppData, DateStr, Day, Days, Goal } from '../logic/types';
import { listOfGoal, type ListName } from './store';

type Kind = 'habits' | 'weekly';

/** Holds the data and notifies the UI; shared by both stores. */
export function createMemory(initial: AppData) {
  let data = initial;
  const listeners = new Set<() => void>();
  return {
    getData: () => data,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    update(change: Partial<AppData>) {
      data = { ...data, ...change };
      listeners.forEach((l) => l());
    },
  };
}

export function upsert<T extends { id: string }>(items: T[], item: T): T[] {
  return items.some((i) => i.id === item.id)
    ? items.map((i) => (i.id === item.id ? item : i))
    : [...items, item];
}

export function without<T extends { id: string }>(items: T[], id: string): T[] {
  return items.filter((i) => i.id !== id);
}

/** A yearly or monthly goal saved in its own list. */
export function withGoal(data: AppData, goal: Goal): Partial<AppData> {
  const list = listOfGoal(goal);
  return { [list]: upsert<Goal>(data[list], goal) };
}

export function withoutGoal(data: AppData, goal: Goal): Partial<AppData> {
  const list = listOfGoal(goal);
  return { [list]: without<Goal>(data[list], goal.id) };
}

export function withOrder(data: AppData, list: ListName, positions: Record<string, number>) {
  const items = data[list].map((i) => (i.id in positions ? { ...i, order: positions[i.id] } : i));
  return { [list]: items } as Partial<AppData>;
}

export function datesWithTicks(days: Days, kind: Kind, id: string): DateStr[] {
  return Object.keys(days).filter((date) => id in days[date]![kind]);
}

export function withoutTicks(days: Days, kind: Kind, id: string): Days {
  const result = { ...days };
  for (const date of datesWithTicks(days, kind, id)) {
    const { [id]: _removed, ...rest } = result[date]![kind];
    const day = { ...result[date]!, [kind]: rest } as Day;
    if (kind === 'weekly' && day.weeklyNotes) {
      const { [id]: _notes, ...weeklyNotes } = day.weeklyNotes;
      day.weeklyNotes = weeklyNotes;
    }
    result[date] = day;
  }
  return result;
}
