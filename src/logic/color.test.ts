import { describe, expect, it } from 'vitest';
import { contrast, hexToHsv, hsvToHex, parseHex, readableOn, textOn } from './color';

const steps = ['00', '33', '66', '80', '99', 'cc', 'ff'];
const SAMPLE = steps.flatMap((r) => steps.flatMap((g) => steps.map((b) => `#${r}${g}${b}`)));

describe('colour conversion', () => {
  it('reads HEX in the usual forms', () => {
    expect(parseHex(' 7FB0FF ')).toBe('#7fb0ff');
    expect(parseHex('#7bf')).toBe('#77bbff');
    expect(['', '#12', '#12345', '#gggggg', 'red'].map(parseHex)).toEqual([null, null, null, null, null]);
  });
  it('goes to HSV and back without changes', () => {
    for (const hex of SAMPLE) expect(hsvToHex(hexToHsv(hex))).toBe(hex);
  });
  it('knows the basic hues, with 360 the same as 0', () => {
    expect(hexToHsv('#00ff00')).toEqual({ h: 120, s: 1, v: 1 });
    expect(hsvToHex({ h: 240, s: 1, v: 1 })).toBe('#0000ff');
    expect(hsvToHex({ h: 360, s: 1, v: 1 })).toBe('#ff0000');
  });
});

describe('contrast', () => {
  it('matches the WCAG extremes', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21);
    expect(contrast('#777777', '#777777')).toBe(1);
  });
  it('text on any colour is readable', () => {
    for (const hex of SAMPLE) expect(contrast(textOn(hex), hex)).toBeGreaterThanOrEqual(4.5);
  });
  it('shades stand out from the background and stay unchanged when they already do', () => {
    for (const bg of ['#cfd7d1', '#3d4943']) {
      for (const hex of SAMPLE) expect(contrast(readableOn(hex, bg), bg)).toBeGreaterThanOrEqual(3);
    }
    expect(readableOn('#1f63c4', '#ffffff')).toBe('#1f63c4');
  });
});
