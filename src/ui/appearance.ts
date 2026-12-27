import {
  Apple, Bike, BookOpen, Briefcase, CircleCheck, CodeXml, CookingPot, Dumbbell, Flag, Flower2, Footprints,
  GlassWater, GraduationCap, HeartPulse, House, Languages, Moon, Mountain, Music, Palette, PawPrint, PenLine,
  Phone, PiggyBank, Pill, Plane, Sprout, Trophy, Users, Waves, type LucideIcon,
} from 'lucide-react';
import type { CSSProperties } from 'react';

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

/** Keys are stored in the database. Contrast is checked in appearance.test.ts. */
export const COLORS = {
  green: { label: 'Zielony', light: '#15784f', dark: '#52c78f' },
  teal: { label: 'Morski', light: '#0b7285', dark: '#45c4d6' },
  blue: { label: 'Niebieski', light: '#1f63c4', dark: '#7fb0ff' },
  purple: { label: 'Fioletowy', light: '#7443c0', dark: '#b99bff' },
  pink: { label: 'Różowy', light: '#b8327a', dark: '#f58cc0' },
  red: { label: 'Czerwony', light: '#bf3030', dark: '#ff8a80' },
  orange: { label: 'Pomarańczowy', light: '#b5500b', dark: '#ffa25c' },
  amber: { label: 'Bursztynowy', light: '#8a6400', dark: '#e8c34a' },
};

/** Text and ticks drawn on top of a colour; same as --on-accent in styles.css. */
export const ON_COLOR = { light: '#ffffff', dark: '#08291a' };

export type IconKey = keyof typeof ICONS;
export type ColorKey = keyof typeof COLORS;
export type ItemKind = 'habit' | 'weekly' | 'year';
export interface Appearance {
  icon: IconKey;
  color: ColorKey;
}

const DEFAULTS: Record<ItemKind, Appearance> = {
  habit: { icon: 'check', color: 'green' },
  weekly: { icon: 'dumbbell', color: 'green' },
  year: { icon: 'flag', color: 'green' },
};

/** Fills in defaults for new items and for ones saved without (or with an unknown) icon or colour. */
export function appearanceOf(
  item: { icon?: string; color?: string } | null,
  kind: ItemKind,
): Appearance {
  const { icon, color } = item ?? {};
  return {
    icon: icon && Object.hasOwn(ICONS, icon) ? (icon as IconKey) : DEFAULTS[kind].icon,
    color: color && Object.hasOwn(COLORS, color) ? (color as ColorKey) : DEFAULTS[kind].color,
  };
}

/** Use together with className "tinted": everything inside takes this colour as its accent. */
export function tint(color: ColorKey): CSSProperties {
  return { '--tint-light': COLORS[color].light, '--tint-dark': COLORS[color].dark } as CSSProperties;
}
