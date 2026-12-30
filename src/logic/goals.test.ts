import { describe, expect, it } from 'vitest';
import {
  clampTarget, entryDateRange, isCompleted, isValidEntryDate, newEntry, monthRange, removeEntry, saveEntry, yearRange,
} from './goals';
import type { MonthGoal, YearGoal } from './types';

const today = '2026-12-24';
const goal = (over: Partial<YearGoal> = {}): YearGoal => ({
  id: 'g', year: 2026, title: 'g', target: 2, entries: [], ...over,
});

describe('success date', () => {
  it('is any day of the goal year up to today', () => {
    expect(isValidEntryDate('2026-01-01', '2026', today)).toBe(true);
    expect(isValidEntryDate(today, '2026', today)).toBe(true);
    expect(isValidEntryDate('2026-12-25', '2026', today)).toBe(false);
    expect(isValidEntryDate('2025-12-31', '2026', today)).toBe(false);
    expect(isValidEntryDate('', '2026', today)).toBe(false);
  });
  it('defaults to today, or to the last day of a past year', () => {
    expect(newEntry(goal(), 'e', today)).toEqual({ id: 'e', date: today });
    expect(newEntry(goal(), 'e', '2027-02-01')?.date).toBe('2026-12-31');
  });
  it('is not available before the year starts', () => {
    expect(entryDateRange('2027', today)).toBeNull();
    expect(newEntry(goal({ year: 2027 }), 'e', today)).toBeNull();
    expect(entryDateRange('2027', '2027-01-01')).toEqual({ min: '2027-01-01', max: '2027-01-01' });
  });
});

describe('entries', () => {
  const full = goal({ entries: [{ id: 'a', date: '2026-03-01' }, { id: 'b', date: '2026-05-01' }] });
  it('complete the goal at the target', () => {
    expect(isCompleted(full)).toBe(true);
    expect(isCompleted(removeEntry(full, 'a'))).toBe(false);
  });
  it('stop at the target', () => {
    expect(newEntry(full, 'c', today)).toBeNull();
    expect(saveEntry(full, { id: 'c', date: today }, today)).toBe(full);
  });
  it('can be redated and removed', () => {
    expect(saveEntry(full, { id: 'a', date: '2026-06-01' }, today).entries.map((e) => e.id)).toEqual(['b', 'a']);
    expect(saveEntry(full, { id: 'a', date: '2027-01-01' }, today)).toBe(full);
    expect(removeEntry(full, 'a').entries.map((e) => e.id)).toEqual(['b']);
  });
});

describe('entry notes', () => {
  it('are trimmed, kept when the date changes and left out when empty', () => {
    const noted = saveEntry(goal(), { id: 'e', date: today, note: ' Lalka\n' }, today);
    expect(noted.entries).toEqual([{ id: 'e', date: today, note: 'Lalka' }]);
    const moved = saveEntry(noted, { ...noted.entries[0]!, date: '2026-02-01' }, today);
    expect(moved.entries).toEqual([{ id: 'e', date: '2026-02-01', note: 'Lalka' }]);
    const cleared = saveEntry(moved, { ...moved.entries[0]!, note: '  ' }, today);
    expect(Object.keys(cleared.entries[0]!)).toEqual(['id', 'date']);
  });
});

describe('target and years', () => {
  it('stays within 1–100 and above existing entries', () => {
    expect(clampTarget(0)).toBe(1);
    expect(clampTarget(500)).toBe(100);
    expect(clampTarget(NaN)).toBe(1);
    expect(clampTarget(2, 5)).toBe(5);
  });
  it('opens years from the first one with goals to 5 ahead', () => {
    expect(yearRange([], today)).toEqual({ min: 2026, max: 2031 });
    expect(yearRange([], '2030-01-01')).toEqual({ min: 2030, max: 2035 });
    expect(yearRange([goal({ year: 2026 }), goal({ year: 2028 })], '2030-01-01')).toEqual({ min: 2026, max: 2035 });
  });
});

describe('monthly goals', () => {
  const monthly = (over: Partial<MonthGoal> = {}): MonthGoal => ({ id: 'm', month: '2026-12', title: 'm', target: 2, entries: [], ...over });
  it('take dates only from their month, up to today', () => {
    expect(entryDateRange('2026-12', today)).toEqual({ min: '2026-12-01', max: today });
    expect(entryDateRange('2026-02', today)).toEqual({ min: '2026-02-01', max: '2026-02-28' });
    expect(entryDateRange('2027-01', today)).toBeNull();
    expect(saveEntry(monthly(), { id: 'e', date: '2026-11-30' }, today).entries).toEqual([]);
    expect(saveEntry(monthly(), { id: 'e', date: '2026-12-01' }, today).entries).toHaveLength(1);
    expect(newEntry(monthly({ month: '2026-11' }), 'e', today)?.date).toBe('2026-11-30');
  });
  it('can be opened from the first month with goals to a year ahead', () => {
    expect(monthRange([], today)).toEqual({ min: '2026-12', max: '2027-12' });
    expect(monthRange([monthly({ month: '2026-03' })], today)).toEqual({ min: '2026-03', max: '2027-12' });
  });
});
