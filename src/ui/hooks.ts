import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import type { DataStore } from '../data/store';
import { toDateStr } from '../logic/dates';
import { sortByOrder } from '../logic/order';
import type { AppData, DateStr } from '../logic/types';
import { accentShades } from './appearance';

export const StoreContext = createContext<DataStore | null>(null);
/** The store's current data; a page that is not visible gets it a moment later. */
export const DataContext = createContext<AppData | null>(null);

/** The store and its data, with every list in the order chosen by the user. */
export function useStore() {
  const store = useContext(StoreContext);
  const raw = useContext(DataContext);
  if (!store || !raw) throw new Error('StoreContext or DataContext is missing');
  const data = useMemo(
    () => ({
      ...raw,
      habits: sortByOrder(raw.habits),
      weeklyGoals: sortByOrder(raw.weeklyGoals),
      yearGoals: sortByOrder(raw.yearGoals),
      monthGoals: sortByOrder(raw.monthGoals),
    }),
    [raw],
  );
  return { store, data };
}

/** Today's local date; moves on at midnight and when the app returns to the foreground. */
export function useToday(): DateStr {
  const [today, setToday] = useState(() => toDateStr(new Date()));
  useEffect(() => {
    const refresh = () => setToday(toDateStr(new Date()));
    const timer = setInterval(refresh, 30_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return today;
}

type Theme = 'light' | 'dark';
export type ThemeChoice = Theme | 'system';
export type ThemeControl = ReturnType<typeof useTheme>;

const systemDark = () => matchMedia('(prefers-color-scheme: dark)');

function savedChoice(): ThemeChoice {
  try {
    const value = localStorage.getItem('theme');
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch {
    return 'system';
  }
}

/** The phone's status bar continues the header, or the page where there is no header. */
function paintStatusBar() {
  const color = getComputedStyle(document.documentElement).getPropertyValue('--status-bar').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
}

/** Follows the system unless the user picks a theme; only that choice is stored, on this device. */
export function useTheme() {
  const [choice, setChoice] = useState(savedChoice);
  const [system, setSystem] = useState<Theme>(() => (systemDark().matches ? 'dark' : 'light'));
  const theme = choice === 'system' ? system : choice;

  useEffect(() => {
    const query = systemDark();
    const onChange = () => setSystem(query.matches ? 'dark' : 'light');
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    paintStatusBar();
  }, [theme]);

  const choose = (next: ThemeChoice) => {
    setChoice(next);
    try {
      // index.html reads this too, before the first paint.
      if (next === 'system') localStorage.removeItem('theme');
      else localStorage.setItem('theme', next);
    } catch {
      // Storage can be blocked; the choice then lasts until reload.
    }
  };
  return { theme, choice, choose };
}

/** Colours the whole app, until the component using it goes away (e.g. after signing out). */
export function useAccent(color: string, theme: Theme) {
  useLayoutEffect(() => {
    const { style } = document.documentElement;
    const s = accentShades(color, theme);
    const variables = {
      '--fill': s.fill,
      '--on-fill': s.onFill,
      '--today': s.today,
      '--edge': s.edge,
      '--accent': s.accent,
      '--on-accent': s.onAccent,
      '--status-bar': s.fill,
    };
    for (const [name, value] of Object.entries(variables)) style.setProperty(name, value);
    paintStatusBar();
    return () => {
      for (const name of Object.keys(variables)) style.removeProperty(name);
      paintStatusBar();
    };
  }, [color, theme]);
}
