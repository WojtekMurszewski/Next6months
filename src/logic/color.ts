export interface Hsv {
  /** 0–360 */
  h: number;
  /** 0–1 */
  s: number;
  /** 0–1 */
  v: number;
}

/** Accepts "#7fb0ff", "7FB0FF" and the short "#7bf"; returns "#rrggbb" or null. */
export function parseHex(text: string): string | null {
  const hex = text.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{6}$/.test(hex)) return `#${hex}`;
  if (/^[0-9a-f]{3}$/.test(hex)) return `#${[...hex].map((c) => c + c).join('')}`;
  return null;
}

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (rgb: number[]) =>
  `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;

/** "a" with the given share (0–1) of "b" mixed in. */
export function mix(a: string, b: string, share: number): string {
  const other = channels(b);
  return toHex(channels(a).map((c, i) => c + (other[i]! - c) * share));
}

export function hexToHsv(hex: string): Hsv {
  const [r, g, b] = channels(hex).map((c) => c / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  let h = 0;
  if (range > 0) {
    if (max === r) h = ((g - b) / range + 6) % 6;
    else if (max === g) h = (b - r) / range + 2;
    else h = (r - g) / range + 4;
  }
  return { h: h * 60, s: max === 0 ? 0 : range / max, v: max };
}

export function hsvToHex({ h, s, v }: Hsv): string {
  const channel = (n: number) => {
    const k = (n + h / 60) % 6;
    return 255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)));
  };
  return toHex([channel(5), channel(3), channel(1)]);
}

function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((value) => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio, 1–21. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** Black or white, whichever reads better; always at least 4.5:1. */
export function textOn(hex: string): string {
  return contrast(hex, '#ffffff') >= contrast(hex, '#000000') ? '#ffffff' : '#000000';
}

/** The colour itself, or the nearest darker or lighter shade that stands out from the background. */
export function readableOn(hex: string, background: string, min = 3): string {
  const lighten = textOn(background) === '#ffffff';
  const { h, s, v } = hexToHsv(hex);
  for (let t = 0; t <= 1; t += 0.05) {
    if (t === 0 && contrast(hex, background) >= min) return hex;
    // Darker shades get more saturated, otherwise pastels turn grey.
    const shade = lighten
      ? hsvToHex({ h, s: s * (1 - t), v: v + (1 - v) * t })
      : hsvToHex({ h, s: Math.min(1, s * (1 + 1.5 * t)), v: v * (1 - t) });
    if (contrast(shade, background) >= min) return shade;
  }
  return lighten ? '#ffffff' : '#000000';
}
