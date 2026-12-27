import type { AppData, DateStr, Day, Days } from '../logic/types';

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

export function datesWithTicks(days: Days, kind: Kind, id: string): DateStr[] {
  return Object.keys(days).filter((date) => id in days[date]![kind]);
}

export function withoutTicks(days: Days, kind: Kind, id: string): Days {
  const result = { ...days };
  for (const date of datesWithTicks(days, kind, id)) {
    const { [id]: _removed, ...rest } = result[date]![kind];
    result[date] = { ...result[date]!, [kind]: rest } as Day;
  }
  return result;
}
