import { describe, expect, it } from 'vitest';
import {
  archiveWeeklyGoal, changeTarget, changeTicks, createWeeklyGoal, isActiveInWeek, targetInWeek, ticksInWeek,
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
    expect(ticksInWeek(days, 'gym', week)).toEqual([week]);
    expect(ticksInWeek(days, 'gym', lastWeek)).toEqual(['2026-12-20', '2026-12-20']);
  });
});

describe('ticking', () => {
  it('allows several ticks on one day and removes the key at zero', () => {
    const once = changeTicks(undefined, goal('gym', 4), 1, today, today);
    const twice = changeTicks(once, goal('gym', 4), 1, today, today);
    expect(twice.weekly).toEqual({ gym: 2 });
    expect(changeTicks(once, goal('gym', 4), -1, today, today).weekly).toEqual({});
    expect(changeTicks(undefined, goal('gym', 4), -1, today, today).weekly).toEqual({});
  });
  it('works on old days, but not in the future or before the goal started', () => {
    expect(changeTicks(undefined, goal('gym', 4), 1, '2026-12-02', today).weekly).toEqual({ gym: 1 });
    expect(changeTicks(undefined, goal('gym', 4), 1, '2026-11-20', today).weekly).toEqual({});
    expect(changeTicks(undefined, goal('gym', 4), 1, '2026-12-25', today).weekly).toEqual({});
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
