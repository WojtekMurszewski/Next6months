import {
  Apple, Bike, BookOpen, Briefcase, CircleCheck, CodeXml, CookingPot, Dumbbell, Flag, Flower2, Footprints,
  GlassWater, GraduationCap, HeartPulse, House, Languages, Moon, Mountain, Music, Palette, PawPrint, PenLine,
  Phone, PiggyBank, Pill, Plane, Sprout, Trophy, Users, Waves, type LucideIcon,
} from 'lucide-react';
import type { CSSProperties } from 'react';
import { contrast, parseHex, readableOn, textOn } from '../logic/color';
import { DEFAULT_PALETTE } from '../logic/palette';

/** Keys are stored in the database: labels and drawings may change, keys may not. */
export const ICONS = {
  check: { label: 'Ptaszek', Icon: CircleCheck },
  dumbbell: { label: 'Hantle', Icon: Dumbbell },
  flag: { label: 'Flaga', Icon: Flag },
  footprints: { label: 'Kroki', Icon: Footprints },
  bike: { label: 'Rower', Icon: Bike },
  mountain: { label: 'Góry', Icon: Mountain },
  waves: { label: 'Pływanie', Icon: Waves },
  trophy: { label: 'Puchar', Icon: Trophy },
  heart: { label: 'Zdrowie', Icon: HeartPulse },
  water: { label: 'Woda', Icon: GlassWater },
  apple: { label: 'Jabłko', Icon: Apple },
  sleep: { label: 'Sen', Icon: Moon },
  pill: { label: 'Leki', Icon: Pill },
  calm: { label: 'Kwiat', Icon: Flower2 },
  book: { label: 'Książka', Icon: BookOpen },
  languages: { label: 'Języki', Icon: Languages },
  study: { label: 'Nauka', Icon: GraduationCap },
  write: { label: 'Pisanie', Icon: PenLine },
  code: { label: 'Programowanie', Icon: CodeXml },
  work: { label: 'Praca', Icon: Briefcase },
  home: { label: 'Dom', Icon: House },
  cook: { label: 'Gotowanie', Icon: CookingPot },
  plant: { label: 'Roślina', Icon: Sprout },
  money: { label: 'Oszczędzanie', Icon: PiggyBank },
  travel: { label: 'Podróż', Icon: Plane },
  phone: { label: 'Telefon', Icon: Phone },
  people: { label: 'Ludzie', Icon: Users },
  pet: { label: 'Zwierzę', Icon: PawPrint },
  music: { label: 'Muzyka', Icon: Music },
  art: { label: 'Sztuka', Icon: Palette },
} satisfies Record<string, { label: string; Icon: LucideIcon }>;

/**
 * Named colours of items saved before any colour could be chosen, with one shade per theme.
 * Keys are stored in the database.
 */
export const COLORS = {
  green: { light: '#15784f', dark: '#52c78f' },
  teal: { light: '#0b7285', dark: '#45c4d6' },
  blue: { light: '#1f63c4', dark: '#7fb0ff' },
  purple: { light: '#7443c0', dark: '#b99bff' },
  pink: { light: '#b8327a', dark: '#f58cc0' },
  red: { light: '#bf3030', dark: '#ff8a80' },
  orange: { light: '#b5500b', dark: '#ffa25c' },
  amber: { light: '#8a6400', dark: '#e8c34a' },
};

/**
 * Theme backgrounds from styles.css: the item's surface, and the one closest to the
 * colours, i.e. the hardest to stand out from.
 */
export const BACKGROUNDS = {
  light: { surface: '#ffffff', hardest: '#cfd7d1' },
  dark: { surface: '#1b231f', hardest: '#3d4943' },
};
/** Below this contrast a filled tile or box blends into its row and gets an outline. */
const BLENDS = 1.6;

export type IconKey = keyof typeof ICONS;
export type ColorKey = keyof typeof COLORS;
export type ItemKind = 'habit' | 'weekly' | 'year';
export interface Appearance {
  icon: IconKey;
  /** "#rrggbb" or a ColorKey. */
  color: string;
}

const DEFAULT_ICON: Record<ItemKind, IconKey> = { habit: 'check', weekly: 'dumbbell', year: 'flag' };

const isNamed = (color: string): color is ColorKey => Object.hasOwn(COLORS, color);

/** Fills in defaults for new items (null) and for ones saved without an icon or colour. */
export function appearanceOf(
  item: { icon?: string; color?: string } | null,
  kind: ItemKind,
): Appearance {
  if (!item) return { icon: DEFAULT_ICON[kind], color: DEFAULT_PALETTE[0]! };
  const { icon, color = '' } = item;
  return {
    icon: icon && Object.hasOwn(ICONS, icon) ? (icon as IconKey) : DEFAULT_ICON[kind],
    color: isNamed(color) ? color : (parseHex(color) ?? 'green'),
  };
}

/** Everything needed to draw with a colour in one theme. */
export function shades(color: string, theme: 'light' | 'dark') {
  const { surface, hardest } = BACKGROUNDS[theme];
  const fill = isNamed(color) ? COLORS[color][theme] : color;
  /** For thin things drawn straight on the background: icons, bars, outlines. */
  const ink = readableOn(fill, hardest);
  return {
    fill,
    onFill: textOn(fill),
    ink,
    onInk: textOn(ink),
    edge: contrast(fill, surface) < BLENDS ? ink : fill,
  };
}

/** Use together with className "tinted": everything inside takes this colour. */
export function tint(color: string): CSSProperties {
  const style: Record<string, string> = {};
  for (const theme of ['light', 'dark'] as const) {
    const s = shades(color, theme);
    style[`--${theme}-fill`] = s.fill;
    style[`--${theme}-on-fill`] = s.onFill;
    style[`--${theme}-ink`] = s.ink;
    style[`--${theme}-on-ink`] = s.onInk;
    style[`--${theme}-edge`] = s.edge;
  }
  return style as CSSProperties;
}
