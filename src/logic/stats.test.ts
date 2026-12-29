import { describe, expect, it } from 'vitest';
import { archiveHabit, createHabit } from './habits';
import { completion, filledStreak, firstMonth, streaks } from './stats';
import type { AppData, Days } from './types';
import { createWeeklyGoal } from './weekly';

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const today = '2026-12-24'; // Thursday
const daily = createHabit('a', 'a', EVERY_DAY, '2026-12-18');
const daysWith = (id: string, ...dates: string[]): Days =>
  Object.fromEntries(dates.map((d) => [d, { habits: { [id]: true as const }, weekly: {}, note: '' }]));

describe('streaks', () => {
  it('are not broken by an unfinished today', () => {
    const days = daysWith('a', '2026-12-22', '2026-12-23');
    expect(streaks([daily], days, today)).toEqual({ current: 2, longest: 2 });
  });
  it('include today once it is done', () => {
    const days = daysWith('a', '2026-12-22', '2026-12-23', today);
    expect(streaks([daily], days, today).current).toBe(3);
  });
  it('are broken by a missed past day', () => {
    const days = daysWith('a', '2026-12-18', '2026-12-19', '2026-12-20', '2026-12-22');
    expect(streaks([daily], days, today)).toEqual({ current: 0, longest: 3 });
  });
  it('skip days with nothing planned', () => {
    const mondays = createHabit('a', 'a', [0], '2026-12-01');
    const days = daysWith('a', '2026-12-07', '2026-12-14', '2026-12-21');
    expect(streaks([mondays], days, today)).toEqual({ current: 3, longest: 3 });
  });
  it('need every planned habit when counted together', () => {
    const other = createHabit('b', 'b', EVERY_DAY, '2026-12-23');
    const days = daysWith('a', '2026-12-21', '2026-12-22', '2026-12-23');
    expect(streaks([daily, other], days, today)).toEqual({ current: 0, longest: 2 });
  });
  it('are broken by a failed today', () => {
    const days = { ...daysWith('a', '2026-12-22', '2026-12-23'), [today]: { habits: { a: false }, weekly: {}, note: '' } };
    expect(streaks([daily], days, today)).toEqual({ current: 0, longest: 2 });
  });
  it('are 0 without habits', () => {
    expect(streaks([], {}, today)).toEqual({ current: 0, longest: 0 });
  });
});

describe('filledStreak', () => {
  const other = createHabit('b', 'b', EVERY_DAY, '2026-12-18');
  it('needs only one of the habits, and does not wait for today', () => {
    const days = daysWith('a', '2026-12-20', '2026-12-22', '2026-12-23');
    expect(filledStreak([daily, other], days, today)).toBe(2);
    expect(filledStreak([daily, other], { ...days, ...daysWith('a', today) }, today)).toBe(3);
  });
  it('counts weekly goals and notes, but not emptied days', () => {
    const days: Days = {
      '2026-12-21': { habits: {}, weekly: { gym: 0 }, note: ' ' },
      '2026-12-22': { habits: {}, weekly: { gym: 1 }, note: '' },
      '2026-12-23': { habits: {}, weekly: {}, note: 'x' },
    };
    expect(filledStreak([daily], days, today)).toBe(2);
    expect(filledStreak([], days, today)).toBe(2);
  });
  it('does not count a day with failed habits only, but counts one with any success', () => {
    const day = (habits: Record<string, boolean>) => ({ habits, weekly: {}, note: '' });
    const days: Days = {
      '2026-12-21': day({ a: true }), '2026-12-22': day({ a: false, b: false }), '2026-12-23': day({ a: true, b: false }),
    };
    expect(filledStreak([daily, other], days, today)).toBe(1);
    // Today is not over yet, so it neither counts nor breaks.
    expect(filledStreak([daily, other], { ...days, [today]: day({ a: false, b: false }) }, today)).toBe(1);
  });
  it('skips days off, but breaks on a gap when there are no habits', () => {
    const mondays = createHabit('a', 'a', [0], '2026-12-01');
    const days = daysWith('a', '2026-12-14', '2026-12-21');
    expect(filledStreak([mondays], days, today)).toBe(2);
    expect(filledStreak([], days, today)).toBe(0);
  });
  it('is 0 without entries and ignores future days', () => {
    expect(filledStreak([daily], {}, today)).toBe(0);
    expect(filledStreak([daily], daysWith('a', '2026-12-25'), today)).toBe(0);
  });
});

describe('completion', () => {
  it('ignores days that are not planned, in the future or still in progress', () => {
    const dates = ['2026-12-17', '2026-12-22', '2026-12-23', today, '2026-12-25'];
    expect(completion([daily], daysWith('a', '2026-12-22'), dates, today)).toBe(0.5);
  });
  it('counts today when everything is marked', () => {
    const failed: Days = { [today]: { habits: { a: false }, weekly: {}, note: '' } };
    expect(completion([daily], failed, [today], today)).toBe(0);
    expect(completion([daily], daysWith('a', today), ['2026-12-23', today], today)).toBe(0.5);
  });
  it('is null when nothing was planned', () => {
    expect(completion([daily], {}, ['2026-12-01'], today)).toBeNull();
  });
  it('keeps past days of an archived habit', () => {
    const archived = archiveHabit(daily, today, false);
    expect(completion([archived], daysWith('a', '2026-12-23'), ['2026-12-23', today], today)).toBe(1);
  });
});

describe('firstMonth', () => {
  const data = (part: Partial<AppData>): AppData => ({
    habits: [], weeklyGoals: [], yearGoals: [], days: {}, palette: [], accent: 'green', ...part,
  });
  it('is the month of the earliest habit, tick or note', () => {
    expect(firstMonth(data({}), today)).toBe('2026-12');
    expect(firstMonth(data({ habits: [daily] }), today)).toBe('2026-12');
    expect(firstMonth(data({ habits: [daily], days: daysWith('a', '2026-10-05') }), today)).toBe('2026-10');
    const yearGoals = [{ id: 'y', year: 2025, title: 'y', target: 1, entries: [{ id: 'e', date: '2025-03-01' }] }];
    expect(firstMonth(data({ habits: [daily], yearGoals }), today)).toBe('2025-03');
  });
  it('ignores emptied days, later starts and a week mostly in the next month', () => {
    const empty: Days = { '2026-09-01': { habits: {}, weekly: {}, note: '' } };
    expect(firstMonth(data({ days: empty, habits: [createHabit('b', 'b', EVERY_DAY, '2027-01-04')] }), today)).toBe('2026-12');
    expect(firstMonth(data({ weeklyGoals: [createWeeklyGoal('g', 'g', 1, '2026-11-30')] }), today)).toBe('2026-12');
    expect(firstMonth(data({ weeklyGoals: [createWeeklyGoal('g', 'g', 1, '2026-11-23')] }), today)).toBe('2026-11');
  });
});
