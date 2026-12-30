import { describe, expect, it } from 'vitest';
import {
  addDays, addMonths, isEditable, isValidDate, monthDays, needsConfirmation, toDateStr, weekDays, weekStartOf, weekdayOf, weeksBetween,
} from './dates';

describe('local dates', () => {
  it('uses the local day just after midnight, when UTC is still on the previous one', () => {
    const d = new Date(2026, 6, 1, 0, 30);
    expect(d.toISOString().slice(0, 10)).toBe('2026-06-30');
    expect(toDateStr(d)).toBe('2026-07-01');
  });
  it('uses the local day just before midnight', () => {
    expect(toDateStr(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  });
  it('moves by whole days across DST changes', () => {
    expect(addDays('2026-03-28', 1)).toBe('2026-03-29');
    expect(addDays('2026-03-29', 1)).toBe('2026-03-30');
    expect(addDays('2026-10-25', 1)).toBe('2026-10-26');
    expect(addDays('2026-10-26', -1)).toBe('2026-10-25');
  });
  it('counts weeks across DST changes and year ends', () => {
    expect(weeksBetween('2026-10-19', '2026-10-26')).toBe(1);
    expect(weeksBetween('2026-12-28', '2026-03-23')).toBe(-40);
    expect(weeksBetween('2026-12-28', '2027-01-04')).toBe(1);
  });
  it('handles year ends and leap years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(monthDays('2028-02')).toHaveLength(29);
    expect(monthDays('2026-12').at(-1)).toBe('2026-12-31');
  });
  it('rejects dates that do not exist', () => {
    expect(isValidDate('2026-02-30')).toBe(false);
    expect(isValidDate('')).toBe(false);
    expect(isValidDate('2026-02-28')).toBe(true);
  });
  it('moves between months', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2027-01', -1)).toBe('2026-12');
  });
});

describe('weeks', () => {
  it('start on Monday', () => {
    expect(weekdayOf('2026-12-21')).toBe(0);
    expect(weekdayOf('2026-12-27')).toBe(6);
    expect(weekStartOf('2026-12-27')).toBe('2026-12-21');
    expect(weekStartOf('2026-12-21')).toBe('2026-12-21');
  });
  it('can span two years', () => {
    expect(weekDays(weekStartOf('2027-01-01'))).toEqual([
      '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03',
    ]);
  });
});

describe('edit window', () => {
  const today = '2027-01-01';
  it('covers every past day and today, but not the future', () => {
    expect(isEditable('2020-01-01', today)).toBe(true);
    expect(isEditable(today, today)).toBe(true);
    expect(isEditable('2027-01-02', today)).toBe(false);
  });
  it('needs confirmation before yesterday', () => {
    expect(needsConfirmation(today, today)).toBe(false);
    expect(needsConfirmation('2026-12-31', today)).toBe(false);
    expect(needsConfirmation('2026-12-30', today)).toBe(true);
  });
});
