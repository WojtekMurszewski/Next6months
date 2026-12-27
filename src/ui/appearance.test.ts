import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast } from '../logic/color';
import { DEFAULT_PALETTE } from '../logic/palette';
import { ACCENTS, BACKGROUNDS, COLORS, ICONS, accentShades, appearanceOf, shades } from './appearance';

const css = readFileSync('src/styles.css', 'utf8');
/** Reads a theme variable: the first definition is the light theme, the second the dark one. */
const themeColor = (name: string, theme: 'light' | 'dark') =>
  [...css.matchAll(new RegExp(`--${name}: (#[0-9a-f]{6});`, 'g'))][theme === 'light' ? 0 : 1]![1]!;

const EXTREMES = ['#ffffff', '#000000', '#808080', '#ffff00', '#0000ff', '#f4f6f3', '#1b231f'];

describe('colours', () => {
  const cases = [...Object.keys(COLORS), ...DEFAULT_PALETTE, ...EXTREMES].flatMap((color) =>
    (['light', 'dark'] as const).map((theme) => ({ color, theme })),
  );
  it.each(cases)('$color is readable in the $theme theme', ({ color, theme }) => {
    const s = shades(color, theme);
    expect(contrast(s.fill, s.onFill)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(s.ink, s.onInk)).toBeGreaterThanOrEqual(4.5);
    for (const background of ['surface', 'bg', 'missed', 'line']) {
      expect(contrast(s.ink, themeColor(background, theme))).toBeGreaterThanOrEqual(3);
    }
    expect(contrast(s.edge, themeColor('surface', theme))).toBeGreaterThanOrEqual(1.6);
  });
  const accents = [...Object.keys(ACCENTS), ...DEFAULT_PALETTE, ...EXTREMES].flatMap((color) =>
    (['light', 'dark'] as const).map((theme) => ({ color, theme })),
  );
  it.each(accents)('$color works as the app colour in the $theme theme', ({ color, theme }) => {
    const { fill, onFill, today, edge, accent, onAccent } = accentShades(color, theme);
    expect(contrast(accent, onAccent)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(fill, onFill)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(today, onFill)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(today, fill)).toBeGreaterThanOrEqual(1.15);
    expect(contrast(edge, themeColor('surface', theme))).toBeGreaterThanOrEqual(1.6);
    for (const [background, min] of [['surface', 4.5], ['bg', 4.5], ['missed', 3], ['line', 3]] as const) {
      expect(contrast(accent, themeColor(background, theme))).toBeGreaterThanOrEqual(min);
    }
  });
  it('falls back to green for an unknown app colour', () => {
    expect(accentShades('nope', 'light').fill).toBe(ACCENTS.green.hex);
  });
  it('starts in the same green as the stylesheet', () => {
    for (const theme of ['light', 'dark'] as const) {
      expect(accentShades('green', theme).accent).toBe(themeColor('accent', theme));
    }
    expect(themeColor('fill', 'light')).toBe(ACCENTS.green.hex);
  });
  it('shows a chosen colour exactly, in both themes', () => {
    expect(shades('#7fb0ff', 'light').fill).toBe('#7fb0ff');
    expect(shades('#7fb0ff', 'dark').fill).toBe('#7fb0ff');
  });
  it('leaves the shades of older named colours alone', () => {
    for (const [name, c] of Object.entries(COLORS)) {
      expect(shades(name, 'light').ink).toBe(c.light);
      expect(shades(name, 'dark').ink).toBe(c.dark);
    }
  });
  it('uses the same backgrounds as the stylesheet', () => {
    for (const theme of ['light', 'dark'] as const) {
      expect(BACKGROUNDS[theme]).toEqual({
        surface: themeColor('surface', theme),
        page: themeColor('bg', theme),
        hardest: themeColor('missed', theme),
        text: themeColor('text', theme),
      });
    }
  });
});

describe('appearance', () => {
  it('offers 30 icons', () => {
    expect(Object.keys(ICONS)).toHaveLength(30);
  });
  it('gives new items the first default colour', () => {
    expect(appearanceOf(null, 'habit')).toEqual({ icon: 'check', color: DEFAULT_PALETTE[0] });
  });
  it('keeps older items as they were', () => {
    expect(appearanceOf({}, 'weekly')).toEqual({ icon: 'dumbbell', color: 'green' });
    expect(appearanceOf({ color: 'blue' }, 'year')).toEqual({ icon: 'flag', color: 'blue' });
  });
  it('accepts any HEX colour and ignores unknown values', () => {
    expect(appearanceOf({ icon: 'water', color: '#123abc' }, 'habit')).toEqual({ icon: 'water', color: '#123abc' });
    expect(appearanceOf({ icon: 'toString', color: 'toString' }, 'habit')).toEqual({ icon: 'check', color: 'green' });
  });
});
