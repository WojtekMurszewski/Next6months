import { describe, expect, it } from 'vitest';
import { dayStatus } from '../logic/habits';
import { isValidEntryDate, periodOfGoal } from '../logic/goals';
import { createGuestStore } from './guestStore';
import { createSampleData } from './sampleData';

describe('sample data', () => {
  it.each(['2026-12-24', '2027-01-01', '2028-02-29'])('is valid on %s', (today) => {
    const data = createSampleData(today);
    expect(Object.keys(data.days).every((d) => d <= today)).toBe(true);
    for (const goal of [...data.yearGoals, ...data.monthGoals]) {
      expect(goal.entries.length).toBeLessThanOrEqual(goal.target);
      expect(goal.entries.every((e) => isValidEntryDate(e.date, periodOfGoal(goal), today))).toBe(true);
    }
    expect(dayStatus(data.habits, data.days, today)).toBe('open');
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

  it('changes the order', () => {
    const store = createGuestStore(createSampleData('2026-12-24'));
    store.saveOrder('habits', { water: 1, reading: 0 });
    expect(store.getData().habits.slice(0, 2).map((h) => h.order)).toEqual([1, 0]);
  });

  it('deletes an item together with its ticks', () => {
    const store = createGuestStore(createSampleData('2026-12-24'));
    store.saveDay('2026-12-24', { habits: {}, weekly: { gym: 1, running: 1 }, weeklyNotes: { gym: ['a'], running: ['b'] }, note: '' });
    store.deleteHabit('water');
    store.deleteWeeklyGoal('gym');
    store.deleteGoal(store.getData().yearGoals.find((g) => g.id === 'rysy')!);
    store.deleteGoal(store.getData().monthGoals.find((g) => g.id === 'cinema')!);
    const { habits, weeklyGoals, yearGoals, days } = store.getData();
    expect([...habits, ...weeklyGoals, ...yearGoals].map((i) => i.id)).not.toEqual(
      expect.arrayContaining(['water']),
    );
    expect(weeklyGoals.some((g) => g.id === 'gym')).toBe(false);
    expect(yearGoals.some((g) => g.id === 'rysy')).toBe(false);
    expect(store.getData().monthGoals.some((g) => g.id === 'cinema')).toBe(false);
    expect(Object.values(days).some((d) => 'water' in d.habits || 'gym' in d.weekly)).toBe(false);
    expect(Object.values(days).some((d) => 'reading' in d.habits)).toBe(true);
    expect(days['2026-12-24']!.weeklyNotes).toEqual({ running: ['b'] });
  });
});
