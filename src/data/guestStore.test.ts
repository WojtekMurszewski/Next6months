import { describe, expect, it } from 'vitest';
import { dayStatus } from '../logic/habits';
import { isValidEntryDate } from '../logic/yearly';
import { createGuestStore } from './guestStore';
import { createSampleData } from './sampleData';

describe('sample data', () => {
  it.each(['2026-12-24', '2027-01-01', '2028-02-29'])('is valid on %s', (today) => {
    const data = createSampleData(today);
    expect(Object.keys(data.days).every((d) => d <= today)).toBe(true);
    for (const goal of data.yearGoals) {
      expect(goal.entries.length).toBeLessThanOrEqual(goal.target);
      expect(goal.entries.every((e) => isValidEntryDate(e.date, goal.year, today))).toBe(true);
    }
    expect(dayStatus(data.habits, data.days, today)).toBe('partial');
  });
});

describe('guest store', () => {
  it('updates existing items, adds new ones and notifies', () => {
    const store = createGuestStore(createSampleData('2026-12-24'));
    const before = store.getData();
    let calls = 0;
    const unsubscribe = store.subscribe(() => calls++);
    store.saveHabit({ ...before.habits[0]!, name: 'Nowa' });
    store.saveHabit({ ...before.habits[0]!, id: 'other' });
    expect(store.getData().habits).toHaveLength(before.habits.length + 1);
    expect(store.getData().habits[0]!.name).toBe('Nowa');
    expect(before.habits[0]!.name).not.toBe('Nowa');
    unsubscribe();
    store.saveDay('2026-12-24', { habits: {}, weekly: {}, note: '' });
    expect(calls).toBe(2);
  });
});
