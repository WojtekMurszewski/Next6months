import { describe, expect, it } from 'vitest';
import { createHabit } from './habits';
import { changeEnd } from './period';
import {
  cellState, completion, dayResult, filledStreak, firstMonth, habitMonth, monthWeeks, streaks, weeklyCompletion, weeklyMonth,
} from './stats';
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
  it('look only at the given range', () => {
    const days = daysWith('a', '2026-12-18', '2026-12-19', '2026-12-20', '2026-12-22');
    expect(streaks([daily], days, today, { from: '2026-12-19', to: '2026-12-20' })).toEqual({ current: 2, longest: 2 });
    expect(streaks([daily], days, today, { from: '2026-12-01', to: '2026-12-31' }).longest).toBe(3);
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
  it('keeps past days of an ended habit', () => {
    const ended = changeEnd(daily, '2026-12-23');
    expect(completion([ended], daysWith('a', '2026-12-23'), ['2026-12-23', today], today)).toBe(1);
  });
});

describe('dayResult', () => {
  const mondays = createHabit('b', 'b', [0], '2026-12-01');
  it('is the share of planned habits that were done', () => {
    const days = daysWith('a', '2026-12-21', '2026-12-22');
    expect(dayResult([daily, mondays], days, '2026-12-21', today)).toBe(0.5);
    expect(dayResult([daily, mondays], days, '2026-12-22', today)).toBe(1);
  });
  it('counts failed and unmarked habits as not done, also today', () => {
    const other = createHabit('c', 'c', EVERY_DAY, '2026-12-18');
    const days: Days = { '2026-12-23': { habits: { a: true, c: false }, weekly: {}, note: '' }, ...daysWith('a', today) };
    expect(dayResult([daily, other], days, '2026-12-23', today)).toBe(0.5);
    expect(dayResult([daily, other], days, today, today)).toBe(0.5);
    expect(dayResult([daily, other], days, '2026-12-22', today)).toBe(0);
  });
  it('is null in the future and with nothing planned', () => {
    expect(dayResult([daily], {}, '2026-12-25', today)).toBeNull();
    expect(dayResult([daily], {}, '2026-12-17', today)).toBeNull();
    expect(dayResult([mondays], {}, '2026-12-22', today)).toBeNull();
  });
});

describe('firstMonth', () => {
  const data = (part: Partial<AppData>): AppData => ({
    habits: [], weeklyGoals: [], yearGoals: [], monthGoals: [], days: {}, palette: [], accent: 'green', ...part,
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

describe('cellState', () => {
  it('tells apart done, missed, not marked yet and not planned', () => {
    const days: Days = { ...daysWith('a', '2026-12-22'), '2026-12-23': { habits: { a: false }, weekly: {}, note: '' } };
    const state = (date: string) => cellState(daily, days, date, today);
    expect(state('2026-12-22')).toBe('done');
    expect(state('2026-12-23')).toBe('missed');
    expect(state('2026-12-21')).toBe('missed');
    expect(state(today)).toBe('open');
    expect(state('2026-12-25')).toBe('off');
    expect(state('2026-12-01')).toBe('off');
  });
});

describe('weeks of a month', () => {
  const gym = createWeeklyGoal('gym', 'gym', 2, '2026-11-30');
  const ticks = (...weeks: [string, number][]): Days =>
    Object.fromEntries(weeks.map(([d, n]) => [d, { habits: {}, weekly: { gym: n }, note: '' }]));

  it('go to the month of their Thursday, each to exactly one', () => {
    expect(monthWeeks('2026-12')).toEqual(['2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28']);
    expect(monthWeeks('2027-01')).toEqual(['2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25']);
  });
  it('count the current week only once its goals are reached', () => {
    const weeks = monthWeeks('2026-12');
    expect(weeklyCompletion([gym], ticks(['2026-12-01', 2], ['2026-12-08', 1], ['2026-12-21', 1]), weeks, today)).toBe(0.5);
    expect(weeklyCompletion([gym], ticks(['2026-12-01', 2], ['2026-12-08', 2], ['2026-12-21', 2]), weeks, today)).toBe(0.75);
    expect(weeklyCompletion([gym], {}, monthWeeks('2026-10'), today)).toBeNull();
  });
  it('are not raised above the target by extra ticks', () => {
    expect(weeklyCompletion([gym], ticks(['2026-12-01', 5]), ['2026-11-30', '2026-12-07'], today)).toBe(0.5);
  });
  it('are compared with as many first weeks of the previous month', () => {
    const older = createWeeklyGoal('gym', 'gym', 2, '2026-11-02');
    const days = ticks(['2026-11-02', 2], ['2026-11-09', 2], ['2026-11-16', 2], ['2026-12-01', 2], ['2026-12-08', 1], ['2026-12-14', 0]);
    expect(weeklyMonth([older], days, '2026-12', today)).toEqual({ ratio: 0.5, change: -50, comparedFirst: 3 });
  });
});

describe('habitMonth', () => {
  const older = createHabit('a', 'a', EVERY_DAY, '2026-10-01');
  it('compares an unfinished month with the same number of days', () => {
    // Today is still open, so 23 days count: 10 done now, 5 of the first 23 before; the last days of November do not matter.
    const dates = (month: string, from: number, n: number) =>
      Array.from({ length: n }, (_, i) => `${month}-${String(from + i).padStart(2, '0')}`);
    const days = daysWith('a', ...dates('2026-12', 1, 10), ...dates('2026-11', 1, 5), ...dates('2026-11', 24, 7));
    expect(habitMonth([older], days, '2026-12', today)).toEqual({ ratio: 10 / 23, change: 21, comparedFirst: 23 });
    expect(habitMonth([older], days, '2026-11', today)).toEqual({ ratio: 12 / 30, change: 40, comparedFirst: null });
  });
  it('has nothing to compare with before the first habit', () => {
    expect(habitMonth([older], {}, '2026-10', today)).toEqual({ ratio: 0, change: null, comparedFirst: null });
    expect(habitMonth([], {}, '2026-10', today).ratio).toBeNull();
  });
});
