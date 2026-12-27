import { Flame } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createFirestoreStore } from './data/firestoreStore';
import { createGuestStore } from './data/guestStore';
import { createSampleData } from './data/sampleData';
import type { DataStore } from './data/store';
import { firebase } from './firebase';
import { toDateStr } from './logic/dates';
import { filledStreak } from './logic/stats';
import { SettingsScreen, type Account } from './screens/SettingsScreen';
import { StartScreen } from './screens/StartScreen';
import { SummaryScreen } from './screens/SummaryScreen';
import { TodayScreen } from './screens/TodayScreen';
import { WeekScreen } from './screens/WeekScreen';
import { YearScreen } from './screens/YearScreen';
import { signOut, useSession } from './session';
import { HeaderContext, Icon, IconButton, type IconName } from './ui/components';
import { StoreContext, useAccent, useTheme, useToday, type ThemeControl } from './ui/hooks';
import { useScreenSwipe } from './ui/useScreenSwipe';

type Tab = 'year' | 'today' | 'week' | 'summary';

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'year', label: 'Rok', icon: 'year' },
  { id: 'today', label: 'Dziś', icon: 'today' },
  { id: 'week', label: 'Tydzień', icon: 'week' },
  { id: 'summary', label: 'Podsumowanie', icon: 'summary' },
];

const SCREENS = {
  year: YearScreen,
  today: TodayScreen,
  week: WeekScreen,
  summary: SummaryScreen,
};

export function App() {
  const { session, retry } = useSession();
  const [guestStore, setGuestStore] = useState<DataStore | null>(null);
  const theme = useTheme();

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
  if (session.status === 'loading') return <Loading />;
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

function Loading() {
  return <p className="loading" role="status">Wczytuję…</p>;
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
  if (!store) return problem ? <main className="start">{problem}</main> : <Loading />;
  return (
    <Shell
      store={store}
      theme={theme}
      banner={problem}
      account={{ email, onLeave: () => void signOut() }}
    />
  );
}

function Shell(props: {
  store: DataStore;
  theme: ThemeControl;
  banner: React.ReactNode;
  account: Account;
}) {
  const today = useToday();
  const [tab, setTab] = useState<Tab>('today');
  /** Side from which the screen comes in after a swipe. */
  const [from, setFrom] = useState<'left' | 'right' | null>(null);
  const main = useRef<HTMLElement>(null);
  const [settings, setSettings] = useState(false);
  const [header, setHeader] = useState<HTMLElement | null>(null);
  const { accent, habits, days } = useSyncExternalStore(props.store.subscribe, props.store.getData);
  useAccent(accent, props.theme.theme);
  const streak = useMemo(() => filledStreak(habits, days, today), [habits, days, today]);
  const Screen = SCREENS[tab];

  const neighbour = (direction: 1 | -1) => TABS[TABS.findIndex((t) => t.id === tab) + direction];
  useScreenSwipe({
    screen: main,
    canMove: (direction) => neighbour(direction) !== undefined,
    onMove: (direction) => {
      const next = neighbour(direction);
      if (!next) return;
      setFrom(direction === 1 ? 'right' : 'left');
      setTab(next.id);
    },
  });

  // Braces matter: scrollTo() returns a promise in newer browsers, which React rejects.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  return (
    <StoreContext value={props.store}>
      <header ref={setHeader}>
        <div className="title-row">
          <p className="streak">
            <Flame aria-hidden="true" />
            <span aria-hidden="true">{streak}</span>
            <span className="visually-hidden">Seria: {streak} {streak === 1 ? 'dzień' : 'dni'} z rzędu</span>
          </p>
          <h1 className="app-name">Next6months</h1>
          <IconButton icon="settings" label="Ustawienia" onClick={() => setSettings(true)} />
        </div>
      </header>
      {props.banner}
      <main
        key={tab}
        ref={main}
        className={from ? `screen from-${from}` : 'screen'}
        aria-label={TABS.find((t) => t.id === tab)?.label}
      >
        {/* A new day resets the screen, so it never stays on yesterday by accident. */}
        <HeaderContext value={header}>
          <Screen key={today} today={today} />
        </HeaderContext>
      </main>
      <nav aria-label="Główne">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-current={t.id === tab ? 'page' : undefined}
            onClick={() => {
              setFrom(null);
              setTab(t.id);
            }}
          >
            <Icon name={t.icon} />
            {t.label}
          </button>
        ))}
      </nav>
      {settings && (
        <SettingsScreen theme={props.theme} account={props.account} onClose={() => setSettings(false)} />
      )}
    </StoreContext>
  );
}
