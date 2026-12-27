import { describe, expect, it } from 'vitest';
import { DEFAULT_PALETTE, MAX_COLORS, addColor, normalizePalette, removeColor, replaceColor } from './palette';

const full = Array.from({ length: MAX_COLORS }, (_, i) => `#0000${String(i + 10)}`);

describe('palette', () => {
  it('starts with 9 different colours', () => {
    expect(new Set(DEFAULT_PALETTE).size).toBe(9);
    expect(normalizePalette(DEFAULT_PALETTE)).toEqual(DEFAULT_PALETTE);
  });
  it('holds between 1 and 14 colours, without repeats', () => {
    expect(addColor(['#111111'], '#222222')).toEqual(['#111111', '#222222']);
    expect(addColor(['#111111'], '#111111')).toEqual(['#111111']);
    expect(addColor(full, '#ffffff')).toBe(full);
    expect(removeColor(['#111111', '#222222'], 0)).toEqual(['#222222']);
    expect(removeColor(['#111111'], 0)).toEqual(['#111111']);
  });
  it('replaces any colour', () => {
    expect(replaceColor(['#111111', '#222222'], 1, '#333333')).toEqual(['#111111', '#333333']);
  });
  it('repairs stored data', () => {
    expect(normalizePalette(undefined)).toBe(DEFAULT_PALETTE);
    expect(normalizePalette([])).toBe(DEFAULT_PALETTE);
    expect(normalizePalette(['#ABCDEF', 'x', 5, '#abcdef'])).toEqual(['#abcdef']);
    expect(normalizePalette([...full, '#ffffff'])).toHaveLength(MAX_COLORS);
  });
});
