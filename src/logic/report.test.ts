import { describe, expect, it } from 'vitest';
import { createHabit } from './habits';
import { buildReport, isKept, reportMonths } from './report';
import type { AppData, Days, YearGoal } from './types';
import { createWeeklyGoal } from './weekly';

const today = '2026-12-24';
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const SECRET = 'prywatne';

const days: Days = {
  '2026-12-01': { habits: { a: true }, weekly: { gym: 2 }, weeklyNotes: { gym: [SECRET, SECRET] }, note: SECRET },
  '2026-12-02': { habits: { a: true, b: false }, weekly: {}, note: SECRET },
};
const yearGoal = (id: string, target: number, ...dates: string[]): YearGoal => ({
  id, year: 2026, title: id, target, entries: dates.map((date, i) => ({ id: `${id}${i}`, date, note: `${id} ${date}` })),
});
const data: AppData = {
  habits: [
    { ...createHabit('a', 'a', EVERY_DAY, '2026-12-01'), archivedFrom: '2026-12-03' },
    { ...createHabit('b', 'b', EVERY_DAY, '2026-12-02'), archivedFrom: '2026-12-03' },
    createHabit('later', 'later', EVERY_DAY, '2027-01-01'),
  ],
  weeklyGoals: [
    { ...createWeeklyGoal('gym', 'gym', 2, '2026-11-30'), archivedFrom: '2026-12-14' },
    createWeeklyGoal('later', 'later', 2, '2027-01-04'),
  ],
  yearGoals: [
    yearGoal('started', 6, '2026-12-05'),
    yearGoal('untouched', 1),
    yearGoal('earlier', 2, '2026-10-02', '2026-11-02'),
    yearGoal('finished', 2, '2026-12-08', '2026-03-01'),
  ],
  monthGoals: [
    { id: 'dec', month: '2026-12', title: 'dec', target: 2, entries: [{ id: 'd', date: '2026-12-05', note: 'kino' }] },
    { id: 'nov', month: '2026-11', title: 'nov', target: 2, entries: [{ id: 'n', date: '2026-11-05' }] },
    { id: 'done', month: '2026-12', title: 'done', target: 1, entries: [{ id: 'x', date: '2026-12-06' }] },
    { id: 'empty', month: '2026-12', title: 'empty', target: 1, entries: [] },
  ],
  days, palette: [], accent: 'green',
};

describe('reportMonths', () => {
  it('gives the period around a month', () => {
    expect(reportMonths('month', '2026-11')).toEqual(['2026-11']);
    expect(reportMonths('quarter', '2026-11')).toEqual(['2026-10', '2026-11', '2026-12']);
    expect(reportMonths('quarter', '2026-01')).toEqual(['2026-01', '2026-02', '2026-03']);
    const year = reportMonths('year', '2026-05');
    expect([year[0], year.at(-1), year.length]).toEqual(['2026-01', '2026-12', 12]);
  });
});

describe('buildReport', () => {
  const report = buildReport(data, 'month', '2026-12', today);

  it('leaves out items without any result', () => {
    expect(report.habits.map((h) => h.habit.id)).toEqual(['a', 'b']);
    expect(report.weekly.map((g) => g.goal.id)).toEqual(['gym']);
    expect(report.yearGoals.map((g) => g.goal.id)).toEqual(['finished', 'started']);
  });
  it('sums up the month', () => {
    expect(report).toMatchObject({ isPartial: true, habitRatio: 2 / 3, weeklyRatio: 0.5, longestStreak: 1, kept: { count: 1, of: 3 } });
    expect(report.habits[0]!.months[0]!.cells.slice(0, 3)).toEqual(['done', 'done', 'off']);
    expect(report.weekly[0]!.weeks.map((w) => [w.done, w.target])).toEqual([[2, 2], [0, 2], [0, null], [0, null], [0, null]]);
  });
  it('shows yearly goals as they were at the end of the period, with its ticks only', () => {
    expect(report.yearGoals[0]).toMatchObject({ count: 2, isCompleted: true, entries: [{ date: '2026-12-08' }] });
    expect(report.yearGoals[1]).toMatchObject({ count: 1, isCompleted: false });
    const october = buildReport(data, 'month', '2026-10', today);
    expect(october.yearGoals).toMatchObject([{ goal: { id: 'earlier' }, count: 1, isCompleted: false }]);
    expect(october).toMatchObject({ isPartial: false, habits: [], weekly: [], habitRatio: null, kept: { count: 0, of: 0 } });
    expect(buildReport(data, 'year', '2026-10', today).yearGoals[0]!.goal.id).toBe('earlier');
  });
  it('shows monthly goals with a tick, completed first, then by month', () => {
    expect(report.monthGoals.map((g) => g.goal.id)).toEqual(['done', 'dec']);
    expect(report.monthGoals[1]).toMatchObject({ count: 1, entries: [{ note: 'kino' }] });
    expect(buildReport(data, 'quarter', '2026-12', today).monthGoals.map((g) => g.goal.id)).toEqual(['done', 'nov', 'dec']);
  });
  it('has results by month for longer periods', () => {
    const quarter = buildReport(data, 'quarter', '2026-10', today);
    expect(quarter.habits[0]!.months.map((m) => m.ratio)).toEqual([null, null, 1]);
    expect(quarter.weekly[0]!.months.map((m) => m.ratio)).toEqual([null, null, 0.5]);
  });
  it('contains no notes of days and weekly ticks', () => {
    for (const kind of ['month', 'quarter', 'year'] as const) {
      expect(JSON.stringify(buildReport(data, kind, '2026-12', today))).not.toContain(SECRET);
    }
  });
});

it('a habit is kept from 80%, as shown', () => {
  expect([0.794, 0.796, 0.8, 1].map(isKept)).toEqual([false, true, true, true]);
});
