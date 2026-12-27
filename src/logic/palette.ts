import { parseHex } from './color';

export const MIN_COLORS = 1;
export const MAX_COLORS = 14;

export const DEFAULT_PALETTE = [
  '#52c78f', // green
  '#45c4d6', // teal
  '#7fb0ff', // blue
  '#b99bff', // purple
  '#f58cc0', // pink
  '#ff8a80', // red
  '#f0383c', // strong red
  '#ffa25c', // orange
  '#e8c34a', // amber
];

/** Cleans up a stored palette; anything unusable gives the default one. */
export function normalizePalette(colors: unknown): string[] {
  if (!Array.isArray(colors)) return DEFAULT_PALETTE;
  const valid = colors.map((c) => (typeof c === 'string' ? parseHex(c) : null)).filter((c) => c !== null);
  const unique = [...new Set(valid)].slice(0, MAX_COLORS);
  return unique.length >= MIN_COLORS ? unique : DEFAULT_PALETTE;
}

export function canAdd(palette: string[], color: string): boolean {
  return palette.length < MAX_COLORS && !palette.includes(color);
}

export function addColor(palette: string[], color: string): string[] {
  return canAdd(palette, color) ? [...palette, color] : palette;
}

export function replaceColor(palette: string[], index: number, color: string): string[] {
  return palette.map((c, i) => (i === index ? color : c));
}

export function removeColor(palette: string[], index: number): string[] {
  return palette.length > MIN_COLORS ? palette.filter((_, i) => i !== index) : palette;
}
