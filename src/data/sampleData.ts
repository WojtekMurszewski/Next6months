import { addDays, addMonths, monthOf, weekStartOf, weekdayOf, yearOf } from '../logic/dates';
import { isPlannedOn } from '../logic/habits';
import { DEFAULT_PALETTE } from '../logic/palette';
import {
  DEFAULT_ACCENT, type AppData, type DateStr, type Days, type Habit, type MonthGoal, type WeeklyGoal, type YearGoal,
} from '../logic/types';

const HISTORY_DAYS = 80;
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

/** Example data for guest mode, placed relative to today. The same day always gives the same data. */
export function createSampleData(today: DateStr): AppData {
  const start = weekStartOf(addDays(today, -HISTORY_DAYS));
  const habits: Habit[] = [
    { ...habit('water', 'Wypić 2 litry wody', EVERY_DAY, start), icon: 'water', color: '#7fb0ff' },
    { ...habit('reading', 'Czytać 20 minut', EVERY_DAY, start), icon: 'book', color: '#b99bff' },
    { ...habit('english', 'Angielski', [0, 1, 2, 3, 4], start), icon: 'languages', color: '#ffa25c' },
    { ...habit('stretching', 'Rozciąganie', [0, 2, 4, 6], addDays(start, 21)), icon: 'calm', color: '#f58cc0' },
    {
      ...habit('sweets', 'Dzień bez słodyczy', EVERY_DAY, start),
      icon: 'apple',
      color: '#ff8a80',
      archivedFrom: addDays(today, -20),
    },
  ];
  const weeklyGoals: WeeklyGoal[] = [
    { id: 'gym', name: 'Siłownia', icon: 'dumbbell', color: '#52c78f', targets: [{ from: start, target: 4 }], activeFrom: start },
    {
      id: 'running',
      name: 'Bieganie',
      icon: 'footprints',
      color: '#ffa25c',
      targets: [
        { from: start, target: 2 },
        { from: weekStartOf(addDays(today, -28)), target: 3 },
      ],
      activeFrom: start,
    },
    {
      id: 'family',
      name: 'Telefon do rodziców',
      icon: 'phone',
      color: '#f58cc0',
      targets: [{ from: start, target: 1 }],
      activeFrom: start,
    },
  ];

  const days: Days = {};
  for (let date = start, i = 0; date <= today; date = addDays(date, 1), i++) {
    const age = HISTORY_DAYS - i;
    const day: Days[string] = { habits: {}, weekly: {}, note: '' };
    habits.forEach((h, index) => {
      if (!isPlannedOn(h, date)) return;
      if (isSampleDone(date, today, i, index)) day.habits[h.id] = true;
      // Today and one earlier day show what is not marked yet.
      else if (date !== today && date !== addDays(today, -4)) day.habits[h.id] = false;
    });
    const weekday = weekdayOf(date);
    if ([0, 1, 3, 5].includes(weekday) && age % 11 !== 0) day.weekly.gym = 1;
    if ([2, 6].includes(weekday)) day.weekly.running = 1;
    if (weekday === 6) day.weekly.family = 1;
    days[date] = day;
  }
  days[addDays(today, -1)]!.note = 'Dobry dzień. Trening rano, wieczorem dwa rozdziały książki.';
  days[addDays(today, -2)]!.note = 'Mało snu, ale plan prawie zrobiony.';

  return {
    habits, weeklyGoals, yearGoals: sampleYearGoals(today), monthGoals: sampleMonthGoals(today), days,
    palette: DEFAULT_PALETTE, accent: DEFAULT_ACCENT,
  };
}

function habit(id: string, name: string, days: number[], from: DateStr): Habit {
  return { id, name, schedule: [{ from, days }], activeFrom: from };
}

function isSampleDone(date: DateStr, today: DateStr, i: number, index: number): boolean {
  if (date === today) return index === 0;
  if (date === addDays(today, -1)) return true;
  if (date === addDays(today, -2)) return index !== 1;
  // Fixed pseudo-random pattern, about 80% done.
  return (i * 37 + index * 53 + i * index * 17) % 100 < 80;
}

function sampleYearGoals(today: DateStr): YearGoal[] {
  const year = yearOf(today);
  const yearStart = `${year}-01-01`;
  let elapsed = 0;
  while (addDays(yearStart, elapsed) < today) elapsed++;
  const goal = (id: string, title: string, target: number, done: number, goalYear = year, notes: string[] = []) => ({
    id,
    year: goalYear,
    title,
    target,
    entries: Array.from({ length: done }, (_, i) => ({
      id: `${id}-${i}`,
      date: addDays(yearStart, Math.floor((elapsed * (i + 1)) / (done + 1))),
      ...(notes[i] && { note: notes[i] }),
    })),
  });
  return [
    { ...goal('rysy', 'Wejść na Rysy', 1, 1), icon: 'mountain', color: '#45c4d6' },
    { ...goal('books', 'Przeczytać 6 książek', 6, 4, year, ['Lalka', 'Solaris', 'Quo vadis', 'Ferdydurke']), icon: 'book', color: '#b99bff' },
    { ...goal('cities', 'Odwiedzić 3 nowe miasta', 3, 2, year, ['Toruń', 'Lublin']), icon: 'travel', color: '#e8c34a' },
    { ...goal('pool', 'Basen 40 razy', 40, 27), icon: 'waves', color: '#7fb0ff' },
    { ...goal('half', 'Przebiec półmaraton', 1, 0, year + 1), icon: 'trophy', color: '#ffa25c' },
    { ...goal('books-next', 'Przeczytać 12 książek', 12, 0, year + 1), icon: 'book', color: '#b99bff' },
  ];
}

function sampleMonthGoals(today: DateStr): MonthGoal[] {
  const month = monthOf(today);
  const elapsed = Number(today.slice(8)) - 1;
  const goal = (id: string, title: string, target: number, done: number, goalMonth = month, notes: string[] = []) => ({
    id,
    month: goalMonth,
    title,
    target,
    entries: Array.from({ length: done }, (_, i) => ({
      id: `${id}-${i}`,
      // In an earlier month spread over its first four weeks.
      date: addDays(`${goalMonth}-01`, Math.floor(((goalMonth === month ? elapsed : 28) * (i + 1)) / (done + 1))),
      ...(notes[i] && { note: notes[i] }),
    })),
  });
  return [
    { ...goal('cinema', 'Pójść do kina', 1, 1, month, ['Seans z przyjaciółmi']), icon: 'people', color: '#f58cc0' },
    { ...goal('recipes', 'Ugotować 4 nowe dania', 4, 2, month, ['Ramen', 'Risotto']), icon: 'cook', color: '#ffa25c' },
    { ...goal('order', 'Uporządkować szafę', 1, 0), icon: 'home', color: '#45c4d6' },
    { ...goal('trip', 'Wycieczka rowerowa', 2, 2, addMonths(month, -1)), icon: 'bike', color: '#52c78f' },
    { ...goal('course', 'Skończyć kurs online', 1, 0, addMonths(month, 1)), icon: 'study', color: '#b99bff' },
  ];
}
