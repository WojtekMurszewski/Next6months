import { Flame } from 'lucide-react';
import {
  memo, startTransition, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState,
  useSyncExternalStore,
} from 'react';
import { createFirestoreStore } from './data/firestoreStore';
import { createGuestStore } from './data/guestStore';
import { createSampleData } from './data/sampleData';
import type { DataStore } from './data/store';
import { firebase } from './firebase';
import { toDateStr } from './logic/dates';
import { filledStreak } from './logic/stats';
import type { DateStr } from './logic/types';
import { MonthScreen } from './screens/MonthScreen';
import { SettingsScreen, type Account } from './screens/SettingsScreen';
import { StartScreen } from './screens/StartScreen';
import { SummaryScreen } from './screens/SummaryScreen';
import { TodayScreen } from './screens/TodayScreen';
import { WeekScreen } from './screens/WeekScreen';
import { YearScreen } from './screens/YearScreen';
import { signOut, useSession } from './session';
import { HeaderContext, Icon, IconButton, type IconName } from './ui/components';
import { DataContext, StoreContext, useAccent, useTheme, useToday, type ThemeControl } from './ui/hooks';
import { Splash, rememberAccent } from './ui/splash';
import { usePageSwipe } from './ui/usePageSwipe';

type Tab = 'year' | 'month' | 'today' | 'week' | 'summary';

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'year', label: 'Rok', icon: 'year' },
  { id: 'month', label: 'Miesiąc', icon: 'month' },
  { id: 'today', label: 'Dziś', icon: 'today' },
  { id: 'week', label: 'Tydzień', icon: 'week' },
  { id: 'summary', label: 'Podsumowanie', icon: 'summary' },
];

const indexOf = (tab: Tab) => TABS.findIndex((t) => t.id === tab);

/** After a swipe the page left behind is reset only once the finger is likely done. */
const RESET_MS = 700;

interface Place {
  tab: Tab;
  /** How many times each page was reset; part of its key. */
  visits: Record<Tab, number>;
  /** Reached with a finger, so it is already in place and needs no transition. */
  swiped: boolean;
}

const SCREENS = {
  year: YearScreen,
  month: MonthScreen,
  today: TodayScreen,
  week: WeekScreen,
  summary: SummaryScreen,
};

export function App() {
  const { session, retry } = useSession();
  const [guestStore, setGuestStore] = useState<DataStore | null>(null);
  const theme = useTheme();

  useEffect(() => {
    if (session.status === 'signedOut' || session.status === 'denied') rememberAccent(null);
  }, [session.status]);

  if (guestStore) {
    return (
      <Shell
        store={guestStore}
        theme={theme}
        account={{ onLeave: () => setGuestStore(null) }}
        banner={
          <div className="guest-banner" role="status">
            <p><strong>Tryb gościa.</strong> To przykładowe dane, zmiany nie są zapisywane.</p>
            <button type="button" onClick={() => setGuestStore(null)}>Wyjdź</button>
          </div>
        }
      />
    );
  }
  if (session.status === 'loading') return <Splash theme={theme.theme} />;
  if (session.status === 'owner') {
    return <OwnerApp key={session.uid} uid={session.uid} email={session.email} theme={theme} />;
  }
  return (
    <StartScreen
      status={session.status}
      onGuest={() => setGuestStore(createGuestStore(createSampleData(toDateStr(new Date()))))}
      onRetry={retry}
    />
  );
}

function OwnerApp({ uid, email, theme }: { uid: string; email: string | null; theme: ThemeControl }) {
  const [store, setStore] = useState<DataStore | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const created = createFirestoreStore(firebase!.db, uid, {
      onReady: () => setStore(created),
      onError: (error) => {
        console.error(error);
        setFailed(true);
      },
    });
    return () => created.close();
  }, [uid]);

  const problem = failed && (
    <div className="notice" role="alert">
      <p>Nie udało się wczytać lub zapisać danych. Odśwież stronę i sprawdź ostatnie zmiany.</p>
    </div>
  );
  if (!store) return problem ? <main className="start">{problem}</main> : <Splash theme={theme.theme} />;
  return (
    <Shell
      store={store}
      theme={theme}
      banner={problem}
      account={{ email, onLeave: () => void signOut() }}
      onAccent={rememberAccent}
    />
  );
}

function Shell(props: {
  store: DataStore;
  theme: ThemeControl;
  banner: React.ReactNode;
  account: Account;
  /** Called with the app's colour at the start and after each change. */
  onAccent?: (accent: string) => void;
}) {
  const today = useToday();
  const [{ tab, visits, swiped }, setPlace] = useState<Place>({
    tab: 'today', visits: { year: 0, month: 0, today: 0, week: 0, summary: 0 }, swiped: true,
  });
  const [settings, setSettings] = useState(false);
  const pages = useRef<HTMLDivElement>(null);
  const data = useSyncExternalStore(props.store.subscribe, props.store.getData);
  const { accent, habits, days } = data;
  useAccent(accent, props.theme.theme);
  const { onAccent } = props;
  useEffect(() => onAccent?.(accent), [accent, onAccent]);
  const streak = useMemo(() => filledStreak(habits, days, today), [habits, days, today]);
  // Pages out of sight are updated after the visible one, so they do not slow down a tap.
  const laterData = useDeferredValue(data);
  const laterStreak = useDeferredValue(streak);

  /**
   * Leaving a page resets it, so it opens again on the current day, week, month or year. After a swipe
   * that waits a moment: drawing a page anew would hold up the next swipe.
   */
  const left = useRef(new Set<Tab>());
  /** Pages used since their last reset; the others need none. */
  const used = useRef(new Set<Tab>());
  const resetTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(resetTimer.current), []);
  const resetLeft = (place: Place): Place => {
    const next = { ...place.visits };
    for (const id of left.current) if (id !== place.tab) next[id]++;
    return { ...place, visits: next };
  };
  const open = (next: Tab, bySwipe: boolean) => {
    if (next === tab) return;
    clearTimeout(resetTimer.current);
    if (used.current.delete(tab)) left.current.add(tab);
    const place = { tab: next, visits, swiped: bySwipe };
    if (!bySwipe) {
      setPlace(resetLeft({ ...place, visits: left.current.has(next) ? { ...visits, [next]: visits[next] + 1 } : visits }));
      left.current.clear();
      return;
    }
    // Back so soon: it stays as it was.
    if (left.current.delete(next)) used.current.add(next);
    setPlace(place);
    if (left.current.size === 0) return;
    resetTimer.current = setTimeout(() => {
      const reset = resetLeft(place);
      left.current.clear();
      startTransition(() => setPlace((now) => (now.tab === place.tab ? reset : now)));
    }, RESET_MS);
  };
  usePageSwipe(pages, (direction) => {
    const next = TABS[indexOf(tab) + direction];
    if (next) open(next.id, true);
  });
  const openSettings = useCallback(() => setSettings(true), []);

  // Before the page is painted. Braces matter: scrollTo() returns a promise in newer browsers.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  // The other pages are prepared after the first one is on screen, and then always kept.
  const ready = useDeferredValue(true, false);

  return (
    <StoreContext value={props.store}>
      <div ref={pages} className={swiped ? undefined : 'by-tap'}>
        {TABS.filter((t) => ready || t.id === tab).map((t) => {
          const place = indexOf(t.id) - indexOf(tab);
          const state = place === 0 ? 'is-current' : place === -1 ? 'is-before' : place === 1 ? 'is-after' : 'is-far';
          return (
            <div
              key={`${t.id}-${visits[t.id]}`}
              className={`page ${state}`}
              inert={place !== 0}
              onClickCapture={() => used.current.add(t.id)}
              onScrollCapture={() => place === 0 && used.current.add(t.id)}
            >
              <DataContext value={place === 0 ? data : laterData}>
                <Page
                  tab={t}
                  today={today}
                  streak={place === 0 ? streak : laterStreak}
                  banner={props.banner}
                  onSettings={openSettings}
                />
              </DataContext>
            </div>
          );
        })}
      </div>
      <nav aria-label="Główne">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-current={t.id === tab ? 'page' : undefined}
            onClick={() => open(t.id, false)}
          >
            <span className="nav-icon"><Icon name={t.icon} /></span>
            {t.label}
          </button>
        ))}
      </nav>
      {settings && (
        <DataContext value={data}>
          <SettingsScreen theme={props.theme} account={props.account} onClose={() => setSettings(false)} />
        </DataContext>
      )}
    </StoreContext>
  );
}

/** A whole screen with its header. Does not know its place, so changing pages does not draw it again. */
const Page = memo(function Page(props: {
  tab: (typeof TABS)[number];
  today: DateStr;
  streak: number;
  banner: React.ReactNode;
  onSettings: () => void;
}) {
  const { tab, today, streak } = props;
  const [strip, setStrip] = useState<HTMLElement | null>(null);
  const Screen = SCREENS[tab.id];
  return (
    <div className="page-body">
      <header>
        <div className="title-row">
          <p className="streak">
            <Flame aria-hidden="true" />
            <span aria-hidden="true">{streak}</span>
            <span className="visually-hidden">Seria: {streak} {streak === 1 ? 'dzień' : 'dni'} z rzędu</span>
          </p>
          <h1 className="app-name">Next6months</h1>
          <IconButton icon="settings" label="Ustawienia" onClick={props.onSettings} />
        </div>
        <div ref={setStrip} className="header-strip" />
      </header>
      <div className="page-content">
        {props.banner}
        <main className="screen" aria-label={tab.label}>
          <HeaderContext value={strip}>
            {/* A new day resets the screen, so it never stays on yesterday by accident. */}
            <Screen key={today} today={today} />
          </HeaderContext>
        </main>
      </div>
    </div>
  );
});
