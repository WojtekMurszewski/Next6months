import { useEffect, useState } from 'react';
import { createFirestoreStore } from './data/firestoreStore';
import { createGuestStore } from './data/guestStore';
import { createSampleData } from './data/sampleData';
import type { DataStore } from './data/store';
import { firebase } from './firebase';
import { toDateStr } from './logic/dates';
import { StartScreen } from './screens/StartScreen';
import { SummaryScreen } from './screens/SummaryScreen';
import { TodayScreen } from './screens/TodayScreen';
import { WeekScreen } from './screens/WeekScreen';
import { YearScreen } from './screens/YearScreen';
import { signOut, useSession } from './session';
import { FormDialog, Icon, IconButton, type IconName } from './ui/components';
import { StoreContext, useTheme, useToday } from './ui/hooks';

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
    return <OwnerApp key={session.uid} uid={session.uid} theme={theme} />;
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

type ThemeControl = ReturnType<typeof useTheme>;

function OwnerApp({ uid, theme }: { uid: string; theme: ThemeControl }) {
  const [store, setStore] = useState<DataStore | null>(null);
  const [failed, setFailed] = useState(false);
  const [leaving, setLeaving] = useState(false);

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
    <>
      <Shell store={store} theme={theme} banner={problem} onSignOut={() => setLeaving(true)} />
      {leaving && (
        <FormDialog
          title="Wylogować się?"
          submitLabel="Wyloguj"
          onSubmit={() => void signOut()}
          onClose={() => setLeaving(false)}
        >
          <p>Dane zostają na Twoim koncie. Zmiany zrobione bez internetu wyślą się po ponownym zalogowaniu na tym urządzeniu.</p>
        </FormDialog>
      )}
    </>
  );
}

function Shell(props: {
  store: DataStore;
  theme: ThemeControl;
  banner: React.ReactNode;
  onSignOut?: () => void;
}) {
  const today = useToday();
  const [tab, setTab] = useState<Tab>('today');
  const dark = props.theme.theme === 'dark';
  const Screen = SCREENS[tab];

  // Braces matter: scrollTo() returns a promise in newer browsers, which React rejects.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  return (
    <StoreContext value={props.store}>
      <header>
        <h1>{TABS.find((t) => t.id === tab)?.label}</h1>
        {props.onSignOut && <IconButton icon="logout" label="Wyloguj" onClick={props.onSignOut} />}
        <IconButton
          icon={dark ? 'sun' : 'moon'}
          label={dark ? 'Włącz jasny motyw' : 'Włącz ciemny motyw'}
          onClick={props.theme.toggle}
        />
      </header>
      {props.banner}
      <main key={tab} className="screen">
        {/* A new day resets the screen, so it never stays on yesterday by accident. */}
        <Screen key={today} today={today} />
      </main>
      <nav aria-label="Główne">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-current={t.id === tab ? 'page' : undefined}
            onClick={() => setTab(t.id)}
          >
            <Icon name={t.icon} />
            {t.label}
          </button>
        ))}
      </nav>
    </StoreContext>
  );
}
