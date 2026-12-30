import { describe, expect, it } from 'vitest';
import { LOCK_AFTER_MS, isAwayTooLong, isUserVerified } from './lock';

describe('isAwayTooLong', () => {
  it('allows a short break', () => {
    expect(isAwayTooLong(1000, 1000)).toBe(false);
    expect(isAwayTooLong(1000, 1000 + LOCK_AFTER_MS - 1)).toBe(false);
  });
  it('locks after a longer one, also when the clock was moved back', () => {
    expect(isAwayTooLong(1000, 1000 + LOCK_AFTER_MS)).toBe(true);
    expect(isAwayTooLong(1000, 999)).toBe(true);
  });
});

describe('isUserVerified', () => {
  const answer = (flags: number) => {
    const bytes = new Uint8Array(37);
    bytes[32] = flags;
    return bytes.buffer;
  };
  it('needs the finger or PIN, not only a tap', () => {
    expect(isUserVerified(answer(0b101))).toBe(true);
    expect(isUserVerified(answer(0b001))).toBe(false);
    expect(isUserVerified(new ArrayBuffer(0))).toBe(false);
  });
});
