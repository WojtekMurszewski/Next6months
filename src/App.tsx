import { useEffect, useState } from 'react';
import { createGuestStore } from './data/guestStore';
import { createSampleData } from './data/sampleData';
import { SummaryScreen } from './screens/SummaryScreen';
import { TodayScreen } from './screens/TodayScreen';
import { WeekScreen } from './screens/WeekScreen';
import { YearScreen } from './screens/YearScreen';
import { Icon, IconButton, type IconName } from './ui/components';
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
  const today = useToday();
  const [store] = useState(() => createGuestStore(createSampleData(today)));
  const [tab, setTab] = useState<Tab>('today');
  const { theme, toggle } = useTheme();
  const Screen = SCREENS[tab];

  // Braces matter: scrollTo() returns a promise in newer browsers, which React rejects.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  return (
    <StoreContext value={store}>
      <header>
        <h1>{TABS.find((t) => t.id === tab)?.label}</h1>
        <IconButton
          icon={theme === 'dark' ? 'sun' : 'moon'}
          label={theme === 'dark' ? 'Włącz jasny motyw' : 'Włącz ciemny motyw'}
          onClick={toggle}
        />
      </header>
      <p className="guest-banner" role="status">
        <strong>Tryb gościa.</strong> To przykładowe dane, zmiany nie są zapisywane.
      </p>
      <main>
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
