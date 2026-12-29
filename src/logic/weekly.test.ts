import { describe, expect, it } from 'vitest';
import {
  archiveWeeklyGoal, changeTarget, createWeeklyGoal, isActiveInWeek, removeTick, saveTick, targetInWeek, tickRange, ticksInWeek,
  weekProgress,
} from './weekly';
import type { Days } from './types';

const today = '2026-12-24'; // Thursday
const week = '2026-12-21';
const lastWeek = '2026-12-14';
const goal = (id: string, target: number) => createWeeklyGoal(id, id, target, '2026-12-01');
const ticks = (date: string, weekly: Record<string, number>): Days => ({
  [date]: { habits: {}, weekly, note: '' },
});

describe('week progress', () => {
  it('does not let extra ticks raise progress or cover another goal', () => {
    const days = ticks(today, { gym: 6, run: 1 });
    expect(weekProgress([goal('gym', 4), goal('run', 4)], days, week)).toEqual({
      done: 5, target: 8, ratio: 5 / 8,
    });
    expect(weekProgress([goal('gym', 4)], days, week).ratio).toBe(1);
  });
  it('is 0 without goals', () => {
    expect(weekProgress([], {}, week).ratio).toBe(0);
  });
  it('counts only ticks from that week', () => {
    const days = { ...ticks('2026-12-20', { gym: 2 }), ...ticks(week, { gym: 1 }) };
    expect(ticksInWeek(days, 'gym', week)).toEqual([{ date: week, index: 0, note: '' }]);
    expect(ticksInWeek(days, 'gym', lastWeek).map((t) => t.date)).toEqual(['2026-12-20', '2026-12-20']);
  });
});

describe('ticking', () => {
  const gym = goal('gym', 4);
  const add = (days: Days, date: string, note = '') => ({ ...days, ...saveTick(days, gym, null, date, note, today) });
  const tick = (date: string, index: number, note = '') => ({ date, index, note });

  it('allows several ticks on one day, each with its own note', () => {
    const days = add(add(add({}, today), today, ' Nogi '), today);
    expect(days[today]).toEqual({ habits: {}, weekly: { gym: 3 }, weeklyNotes: { gym: ['', 'Nogi', ''] }, note: '' });
    expect(ticksInWeek(days, 'gym', week)[1]).toEqual(tick(today, 1, 'Nogi'));
  });
  it('removes the chosen tick, and all traces of the last one', () => {
    const days = add(add({}, today, 'a'), today, 'b');
    const one = removeTick(days, gym, tick(today, 0));
    expect(one[today]).toMatchObject({ weekly: { gym: 1 }, weeklyNotes: { gym: ['b'] } });
    expect(removeTick(one, gym, tick(today, 0))[today]).toEqual({ habits: {}, weekly: {}, note: '' });
  });
  it('changes a note and moves a tick to another day', () => {
    const days = add(add({}, today, 'a'), week, 'b');
    expect(saveTick(days, gym, tick(today, 0), today, '', today)).toEqual({ [today]: { habits: {}, weekly: { gym: 1 }, note: '' } });
    const moved = saveTick(days, gym, tick(today, 0), week, 'c', today);
    expect(moved[today]!.weekly).toEqual({});
    expect(moved[week]).toMatchObject({ weekly: { gym: 2 }, weeklyNotes: { gym: ['b', 'c'] } });
  });
  it('keeps the rest of the day', () => {
    const day = { habits: { a: false }, weekly: { run: 1 }, weeklyNotes: { run: ['x'] }, note: 'n' };
    const days = add({ [today]: day }, today, 'y');
    expect(days[today]).toEqual({ ...day, weekly: { run: 1, gym: 1 }, weeklyNotes: { run: ['x'], gym: ['y'] } });
    expect(removeTick(days, gym, tick(today, 0))[today]).toEqual(day);
  });
  it('works on old days, but not in the future or before the goal started', () => {
    expect(add({}, '2026-12-02')['2026-12-02']!.weekly).toEqual({ gym: 1 });
    expect(saveTick({}, gym, null, '2026-11-20', '', today)).toEqual({});
    expect(saveTick({}, gym, null, '2026-12-25', '', today)).toEqual({});
  });
  it('offers days of one week, up to today', () => {
    expect(tickRange(week, today)).toEqual({ min: week, max: today });
    expect(tickRange(lastWeek, today)).toEqual({ min: lastWeek, max: '2026-12-20' });
    expect(tickRange('2026-12-28', today)).toBeNull();
  });
});

describe('changing a goal keeps its history', () => {
  it('applies a new target from the current week', () => {
    const g = changeTarget(changeTarget(goal('gym', 4), 2, today), 3, today);
    expect(targetInWeek(g, lastWeek)).toBe(4);
    expect(targetInWeek(g, week)).toBe(3);
    expect(g.targets).toHaveLength(2);
  });
  it('shows a goal from the week it was added', () => {
    const g = createWeeklyGoal('a', 'a', 1, today);
    expect(isActiveInWeek(g, lastWeek)).toBe(false);
    expect(isActiveInWeek(g, week)).toBe(true);
  });
  it('archives from this week, or from the next one if there are ticks', () => {
    const empty = archiveWeeklyGoal(goal('gym', 4), today, {});
    expect(isActiveInWeek(empty, week)).toBe(false);
    expect(isActiveInWeek(empty, lastWeek)).toBe(true);
    const ticked = archiveWeeklyGoal(goal('gym', 4), today, ticks(week, { gym: 1 }));
    expect(isActiveInWeek(ticked, week)).toBe(true);
    expect(isActiveInWeek(ticked, '2026-12-28')).toBe(false);
  });
});
