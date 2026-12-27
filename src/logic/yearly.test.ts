import { describe, expect, it } from 'vitest';
import {
  addEntry, availableYears, changeEntryDate, clampYearTarget, entryDateRange, isCompleted, isValidEntryDate, removeEntry,
} from './yearly';
import type { YearGoal } from './types';

const today = '2026-12-24';
const goal = (over: Partial<YearGoal> = {}): YearGoal => ({
  id: 'g', year: 2026, title: 'g', target: 2, entries: [], ...over,
});

describe('success date', () => {
  it('is any day of the goal year up to today', () => {
    expect(isValidEntryDate('2026-01-01', 2026, today)).toBe(true);
    expect(isValidEntryDate(today, 2026, today)).toBe(true);
    expect(isValidEntryDate('2026-12-25', 2026, today)).toBe(false);
    expect(isValidEntryDate('2025-12-31', 2026, today)).toBe(false);
    expect(isValidEntryDate('', 2026, today)).toBe(false);
  });
  it('defaults to today, or to the last day of a past year', () => {
    expect(addEntry(goal(), 'e', today).entries).toEqual([{ id: 'e', date: today }]);
    expect(addEntry(goal(), 'e', '2027-02-01').entries[0]?.date).toBe('2026-12-31');
  });
  it('is not available before the year starts', () => {
    expect(entryDateRange(2027, today)).toBeNull();
    expect(addEntry(goal({ year: 2027 }), 'e', today).entries).toEqual([]);
    expect(entryDateRange(2027, '2027-01-01')).toEqual({ min: '2027-01-01', max: '2027-01-01' });
  });
});

describe('entries', () => {
  const full = goal({ entries: [{ id: 'a', date: '2026-03-01' }, { id: 'b', date: '2026-05-01' }] });
  it('complete the goal at the target', () => {
    expect(isCompleted(full)).toBe(true);
    expect(isCompleted(removeEntry(full, 'a'))).toBe(false);
  });
  it('stop at the target', () => {
    expect(addEntry(full, 'c', today)).toBe(full);
  });
  it('can be redated and removed', () => {
    expect(changeEntryDate(full, 'a', '2026-06-01', today).entries.map((e) => e.id)).toEqual(['b', 'a']);
    expect(changeEntryDate(full, 'a', '2027-01-01', today)).toBe(full);
    expect(removeEntry(full, 'a').entries.map((e) => e.id)).toEqual(['b']);
  });
});

describe('target and years', () => {
  it('stays within 1–100 and above existing entries', () => {
    expect(clampYearTarget(0)).toBe(1);
    expect(clampYearTarget(500)).toBe(100);
    expect(clampYearTarget(NaN)).toBe(1);
    expect(clampYearTarget(2, 5)).toBe(5);
  });
  it('offers 2026 and 2027, the current year and years with goals', () => {
    expect(availableYears([], today)).toEqual([2026, 2027]);
    expect(availableYears([goal({ year: 2029 })], '2028-01-01')).toEqual([2026, 2027, 2028, 2029]);
  });
});
