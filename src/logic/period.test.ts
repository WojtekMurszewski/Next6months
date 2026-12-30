import { describe, expect, it } from 'vitest';
import { changeSchedule, changeStart, createHabit, dayStatus, isPlannedOn } from './habits';
import { changeEnd, earliestEnd, endOf, latestStart } from './period';
import { createWeeklyGoal, isActiveInWeek, targetInWeek } from './weekly';

const today = '2026-12-24'; // Thursday
const habit = createHabit('a', 'a', [0, 1, 2, 3, 4, 5, 6], '2026-12-01');

describe('limits', () => {
  it('keep the start up to the first tick, also in the future without any', () => {
    expect(latestStart([])).toBeNull();
    expect(latestStart(['2026-12-12', '2026-12-10'])).toBe('2026-12-10');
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
  it('brings an ended habit back when removed', () => {
    const h = changeEnd(habit, '2026-12-23');
    expect(isPlannedOn(h, today)).toBe(false);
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
  it('is open again when the end of an ended goal is removed', () => {
    const g = changeEnd(createWeeklyGoal('g', 'g', 3, '2026-12-01'), '2026-12-20');
    expect(isActiveInWeek(g, '2026-12-21')).toBe(false);
    expect(isActiveInWeek(changeEnd(g, null), '2026-12-21')).toBe(true);
  });
});

describe('a habit starting in the future', () => {
  const later = createHabit('b', 'b', [0, 1, 2, 3, 4, 5, 6], '2027-01-04');
  it('is planned only from its first day', () => {
    expect(['2026-12-24', '2027-01-03', '2027-01-04'].map((d) => isPlannedOn(later, d))).toEqual([false, false, true]);
    expect(dayStatus([later], {}, today)).toBe('unplanned');
  });
  it('keeps its start when the weekdays change, and can be moved both ways', () => {
    const mondays = changeSchedule(later, [0], today, false);
    expect(['2026-12-28', '2027-01-04', '2027-01-05'].map((d) => isPlannedOn(mondays, d))).toEqual([false, true, false]);
    expect(isPlannedOn(changeStart(mondays, '2026-12-28'), '2026-12-28')).toBe(true);
    expect(isPlannedOn(changeStart(mondays, '2027-01-11'), '2027-01-04')).toBe(false);
  });
});
