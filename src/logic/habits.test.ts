import { describe, expect, it } from 'vitest';
import {
  archiveHabit, changeSchedule, changeStart, closeDay, createHabit, cycleHabit, dayStatus, isPlannedOn, setNote,
} from './habits';
import type { Day, Habit } from './types';

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const today = '2026-12-24'; // Thursday
const old = (id: string, days = EVERY_DAY): Habit => createHabit(id, id, days, '2026-12-01');
const done = (...ids: string[]): Day => ({
  habits: Object.fromEntries(ids.map((id) => [id, true as const])), weekly: {}, note: '',
});

describe('day status', () => {
  const habits = [old('a'), old('b'), old('weekend', [5, 6])];
  it('needs only the habits planned for that day', () => {
    expect(dayStatus(habits, { [today]: done('a', 'b') }, today)).toBe('all');
    expect(dayStatus(habits, { [today]: done('a') }, today)).toBe('open');
    expect(dayStatus(habits, {}, today)).toBe('open');
    expect(dayStatus([old('weekend', [5, 6])], {}, today)).toBe('unplanned');
  });
  it('is settled when everything is marked, but not all done', () => {
    const marked = (habits: Day['habits']) => ({ [today]: { habits, weekly: {}, note: '' } });
    expect(dayStatus(habits, marked({ a: true, b: false }), today)).toBe('settled');
    expect(dayStatus(habits, marked({ a: false, b: false }), today)).toBe('settled');
    expect(dayStatus(habits, marked({ b: false }), today)).toBe('open');
  });
});

describe('changing a habit keeps its history', () => {
  it('is not planned before it was added', () => {
    const h = createHabit('a', 'a', EVERY_DAY, today);
    expect(isPlannedOn(h, '2026-12-23')).toBe(false);
    expect(isPlannedOn(h, today)).toBe(true);
  });
  it('applies a new schedule from today', () => {
    const h = changeSchedule(old('a'), [0], today, false);
    expect(isPlannedOn(h, '2026-12-23')).toBe(true);
    expect(isPlannedOn(h, today)).toBe(false);
    expect(isPlannedOn(h, '2026-12-28')).toBe(true);
  });
  it('keeps a tick already made today', () => {
    const h = changeSchedule(old('a'), [0], today, true);
    expect(isPlannedOn(h, today)).toBe(true);
    expect(isPlannedOn(h, '2026-12-25')).toBe(false);
    expect(isPlannedOn(archiveHabit(old('a'), today, true), today)).toBe(true);
  });
  it('uses the last of several changes made on one day', () => {
    const h = changeSchedule(changeSchedule(old('a'), [0], today, true), EVERY_DAY, today, true);
    expect(h.schedule).toHaveLength(2);
    expect(isPlannedOn(h, '2026-12-25')).toBe(true);
  });
  it('archives from today without touching earlier days', () => {
    const h = archiveHabit(old('a'), today, false);
    expect(isPlannedOn(h, today)).toBe(false);
    expect(isPlannedOn(h, '2026-12-23')).toBe(true);
  });
});

describe('editing a day', () => {
  it('goes from empty through done and failed back to empty', () => {
    const ticked = cycleHabit(undefined, old('a'), today, today);
    expect(ticked.habits).toEqual({ a: true });
    const failed = cycleHabit(ticked, old('a'), today, today);
    expect(failed.habits).toEqual({ a: false });
    expect(cycleHabit(failed, old('a'), today, today).habits).toEqual({});
  });
  it('closes a day: only what is planned and not marked becomes failed', () => {
    const habits = [old('a'), old('b'), old('weekend', [5, 6])];
    const day = { habits: { a: true }, weekly: { gym: 1 }, note: 'x' };
    expect(closeDay(day, habits, today, today)).toEqual({ ...day, habits: { a: true, b: false } });
    expect(closeDay(undefined, habits, '2026-12-01', today).habits).toEqual({ a: false, b: false });
    expect(closeDay(undefined, habits, '2026-12-25', today).habits).toEqual({});
  });
  it('works on old days, but not before the habit started', () => {
    expect(cycleHabit(undefined, old('a'), '2026-12-01', today).habits).toEqual({ a: true });
    expect(cycleHabit(undefined, old('a'), '2026-11-30', today).habits).toEqual({});
  });
  it('ignores days in the future or not planned', () => {
    expect(cycleHabit(undefined, old('a'), '2026-12-25', today).habits).toEqual({});
    expect(cycleHabit(undefined, old('a', [0]), today, today).habits).toEqual({});
  });
  it('allows notes on past days, not future ones', () => {
    expect(setNote(undefined, 'x', '2026-12-21', today).note).toBe('x');
    expect(setNote(undefined, 'x', '2026-11-01', today).note).toBe('x');
    expect(setNote(undefined, 'x', '2026-12-25', today).note).toBe('');
  });
});

describe('first day', () => {
  it('can be moved back, following the oldest schedule', () => {
    const h = changeStart(changeSchedule(old('a', [0]), EVERY_DAY, today, false), '2026-11-02');
    expect(isPlannedOn(h, '2026-11-01')).toBe(false);
    expect(isPlannedOn(h, '2026-11-02')).toBe(true); // Monday
    expect(isPlannedOn(h, '2026-11-03')).toBe(false);
    expect(isPlannedOn(h, today)).toBe(true);
  });
  it('can be moved forward past a schedule change', () => {
    const h = changeStart(changeSchedule(old('a', [0]), EVERY_DAY, '2026-12-10', false), '2026-12-15');
    expect(h.schedule).toEqual([{ from: '2026-12-15', days: EVERY_DAY }]);
    expect(isPlannedOn(h, '2026-12-14')).toBe(false);
  });
});
