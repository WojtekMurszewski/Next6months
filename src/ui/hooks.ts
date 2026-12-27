import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { DataStore } from '../data/store';
import { toDateStr } from '../logic/dates';
import { sortByOrder } from '../logic/order';
import type { DateStr } from '../logic/types';

export const StoreContext = createContext<DataStore | null>(null);

/** The store and its data, with every list in the order chosen by the user. */
export function useStore() {
  const store = useContext(StoreContext);
  if (!store) throw new Error('StoreContext is missing');
  const raw = useSyncExternalStore(store.subscribe, store.getData);
  const data = useMemo(
    () => ({
      ...raw,
      habits: sortByOrder(raw.habits),
      weeklyGoals: sortByOrder(raw.weeklyGoals),
      yearGoals: sortByOrder(raw.yearGoals),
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
const systemDark = () => matchMedia('(prefers-color-scheme: dark)');

function savedTheme(): Theme | null {
  try {
    const value = localStorage.getItem('theme');
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

/** Follows the system until the user picks a theme; only that choice is stored. */
export function useTheme() {
  const [choice, setChoice] = useState(savedTheme);
  const [system, setSystem] = useState<Theme>(() => (systemDark().matches ? 'dark' : 'light'));
  const theme = choice ?? system;

  useEffect(() => {
    const query = systemDark();
    const onChange = () => setSystem(query.matches ? 'dark' : 'light');
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const background = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background);
  }, [theme]);

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    setChoice(next);
    try {
      localStorage.setItem('theme', next);
    } catch {
      // Storage can be blocked; the choice then lasts until reload.
    }
  };
  return { theme, toggle };
}
