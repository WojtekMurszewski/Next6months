import { describe, expect, it } from 'vitest';
import { pickOther } from './celebration';

describe('pickOther', () => {
  const steps = [0, 0.2, 0.4, 0.6, 0.8, 0.999];
  it('can give every item at first', () => {
    expect(new Set(steps.map((r) => pickOther(3, null, () => r)))).toEqual(new Set([0, 1, 2]));
  });
  it('gives every item but the last one', () => {
    for (const last of [0, 1, 2]) {
      const picked = new Set(steps.map((r) => pickOther(3, last, () => r)));
      expect(picked).toEqual(new Set([0, 1, 2].filter((i) => i !== last)));
    }
  });
  it('works with a single item', () => {
    expect(pickOther(1, 0, () => 0.9)).toBe(0);
  });
});
