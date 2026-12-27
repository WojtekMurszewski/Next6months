import { describe, expect, it } from 'vitest';
import { archiveHabit, createHabit, isPlannedOn } from './habits';
import { changeEnd, earliestEnd, endOf, latestStart } from './period';
import { archiveWeeklyGoal, createWeeklyGoal, isActiveInWeek, targetInWeek } from './weekly';

const today = '2026-12-24'; // Thursday
const habit = createHabit('a', 'a', [0, 1, 2, 3, 4, 5, 6], '2026-12-01');

describe('limits', () => {
  it('keep the start up to today and the first tick', () => {
    expect(latestStart([], today)).toBe(today);
    expect(latestStart(['2026-12-12', '2026-12-10'], today)).toBe('2026-12-10');
  });
  it('keep the end after the start and the last tick', () => {
    expect(earliestEnd([], '2026-12-05')).toBe('2026-12-05');
    expect(earliestEnd(['2026-12-12', '2026-12-10'], '2026-12-05')).toBe('2026-12-12');
  });
});

describe('end of a habit', () => {
  it('is the last day planned, and can be removed again', () => {
    const h = changeEnd(habit, '2026-12-20');
    expect(endOf(h)).toBe('2026-12-20');
    expect(isPlannedOn(h, '2026-12-20')).toBe(true);
    expect(isPlannedOn(h, '2026-12-21')).toBe(false);
    expect(changeEnd(h, null)).toEqual(habit);
    expect('archivedFrom' in changeEnd(h, null)).toBe(false);
  });
  it('brings an archived habit back when removed', () => {
    const h = archiveHabit(habit, today, false);
    expect(endOf(h)).toBe('2026-12-23');
    expect(isPlannedOn(changeEnd(h, null), today)).toBe(true);
  });
});

describe('period of a weekly goal', () => {
  it('covers weeks from the start to the Sunday of the end', () => {
    const g = changeEnd(createWeeklyGoal('g', 'g', 3, '2026-12-07'), '2026-12-20');
    expect(['2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21'].map((w) => isActiveInWeek(g, w))).toEqual([
      false, true, true, false,
    ]);
  });
  it('uses the oldest target after the start is moved back', () => {
    const g = { ...createWeeklyGoal('g', 'g', 3, today), activeFrom: '2026-11-02' };
    expect(isActiveInWeek(g, '2026-11-02')).toBe(true);
    expect(targetInWeek(g, '2026-11-02')).toBe(3);
  });
  it('is open again when the end of an archived goal is removed', () => {
    const g = archiveWeeklyGoal(createWeeklyGoal('g', 'g', 3, '2026-12-01'), today, {});
    expect(endOf(g)).toBe('2026-12-20');
    expect(isActiveInWeek(changeEnd(g, null), '2026-12-21')).toBe(true);
  });
});
