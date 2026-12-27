import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COLORS, ICONS, ON_COLOR, appearanceOf } from './appearance';

const css = readFileSync('src/styles.css', 'utf8');
/** Reads a theme variable: the first definition is the light theme, the second the dark one. */
const themeColor = (name: string, theme: 'light' | 'dark') =>
  [...css.matchAll(new RegExp(`--${name}: (#[0-9a-f]{6});`, 'g'))][theme === 'light' ? 0 : 1]![1]!;

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe('colours', () => {
  const cases = Object.entries(COLORS).flatMap(([key, c]) =>
    (['light', 'dark'] as const).map((theme) => ({ key, theme, color: c[theme] })),
  );
  it.each(cases)('$key is readable in the $theme theme', ({ theme, color }) => {
    expect(contrast(color, ON_COLOR[theme])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(color, themeColor('surface', theme))).toBeGreaterThanOrEqual(3);
    expect(contrast(color, themeColor('bg', theme))).toBeGreaterThanOrEqual(3);
    // A done cell next to a missed one, and a filled progress bar on its track.
    expect(contrast(color, themeColor('missed', theme))).toBeGreaterThanOrEqual(3);
    expect(contrast(color, themeColor('line', theme))).toBeGreaterThanOrEqual(3);
  });
  it('use the same text colour as the stylesheet', () => {
    expect(ON_COLOR).toEqual({ light: themeColor('on-accent', 'light'), dark: themeColor('on-accent', 'dark') });
  });
});

describe('appearance', () => {
  it('offers 30 icons and 8 colours', () => {
    expect(Object.keys(ICONS)).toHaveLength(30);
    expect(Object.keys(COLORS)).toHaveLength(8);
  });
  it('has defaults for new items and older ones saved without it', () => {
    expect(appearanceOf(null, 'habit')).toEqual({ icon: 'check', color: 'green' });
    expect(appearanceOf({}, 'weekly')).toEqual({ icon: 'dumbbell', color: 'green' });
    expect(appearanceOf({ color: 'blue' }, 'year')).toEqual({ icon: 'flag', color: 'blue' });
  });
  it('ignores unknown values', () => {
    expect(appearanceOf({ icon: 'toString', color: 'nope' }, 'habit')).toEqual({ icon: 'check', color: 'green' });
  });
});
