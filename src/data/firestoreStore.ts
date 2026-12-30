import {
  collection, deleteDoc, deleteField, doc, onSnapshot, setDoc, writeBatch,
  type DocumentData, type Firestore, type QuerySnapshot,
} from 'firebase/firestore';
import { DEFAULT_PALETTE, normalizePalette } from '../logic/palette';
import { DEFAULT_ACCENT, EMPTY_DAY, type Day, type Days } from '../logic/types';
import { createMemory, datesWithTicks, upsert, withGoal, withOrder, without, withoutGoal, withoutTicks } from './memory';
import { listOfGoal, type DataStore } from './store';

/** Firestore allows 500 writes in one batch. */
const BATCH_SIZE = 450;

export interface FirestoreStore extends DataStore {
  close(): void;
}

interface Callbacks {
  /** All collections have arrived, from the server or from the offline cache. */
  onReady: () => void;
  onError: (error: Error) => void;
}

/**
 * Only the changed fields, so that two devices ticking different things on the same day
 * (one of them possibly offline) do not overwrite each other.
 */
export function dayPatch(before: Day, after: Day, remove: () => unknown): DocumentData {
  const patch: DocumentData = {};
  for (const kind of ['habits', 'weekly', 'weeklyNotes'] as const) {
    const [old, now]: Record<string, unknown>[] = [before[kind] ?? {}, after[kind] ?? {}];
    const changes: DocumentData = {};
    for (const id of new Set([...Object.keys(old!), ...Object.keys(now!)])) {
      if (!(id in now!)) changes[id] = remove();
      // Notes are lists, so they are compared by content.
      else if (JSON.stringify(old![id]) !== JSON.stringify(now![id])) changes[id] = now![id];
    }
    if (Object.keys(changes).length > 0) patch[kind] = changes;
  }
  if (before.note !== after.note) patch.note = after.note;
  return patch;
}

export function createFirestoreStore(db: Firestore, uid: string, callbacks: Callbacks): FirestoreStore {
  const memory = createMemory({
    habits: [],
    weeklyGoals: [],
    yearGoals: [],
    monthGoals: [],
    days: {},
    palette: DEFAULT_PALETTE,
    accent: DEFAULT_ACCENT,
  });
  const { getData, update } = memory;
  const path = (name: string) => collection(db, 'users', uid, name);
  const paletteDoc = doc(db, 'users', uid, 'settings', 'palette');
  const appearanceDoc = doc(db, 'users', uid, 'settings', 'appearance');
  // Offline, these promises stay pending until the connection is back; never await them in the UI.
  const run = (write: Promise<void>) => void write.catch(callbacks.onError);

  const waiting = new Set(['habits', 'weeklyGoals', 'yearGoals', 'monthGoals', 'days', 'appearance']);
  const arrived = (name: string) => {
    if (waiting.delete(name) && waiting.size === 0) callbacks.onReady();
  };
  const listen = (name: string, apply: (snapshot: QuerySnapshot) => void) =>
    onSnapshot(
      path(name),
      (snapshot) => {
        apply(snapshot);
        arrived(name);
      },
      callbacks.onError,
    );
  const items = <T>(snapshot: QuerySnapshot) =>
    snapshot.docs.map((d) => ({ ...d.data(), id: d.id }) as T);

  const stop = [
    listen('habits', (s) => update({ habits: items(s) })),
    listen('weeklyGoals', (s) => update({ weeklyGoals: items(s) })),
    listen('yearGoals', (s) => update({ yearGoals: items(s) })),
    listen('monthGoals', (s) => update({ monthGoals: items(s) })),
    listen('days', (s) => {
      const days: Days = {};
      for (const d of s.docs) days[d.id] = { ...EMPTY_DAY, ...d.data() };
      update({ days });
    }),
    // Waited for, so that the app never flashes in the default colour first.
    onSnapshot(
      appearanceDoc,
      (d) => {
        const accent: unknown = d.data()?.accent;
        update({ accent: typeof accent === 'string' ? accent : DEFAULT_ACCENT });
        arrived('appearance');
      },
      callbacks.onError,
    ),
    // Not needed to start the app: the default palette is used until this arrives.
    onSnapshot(
      paletteDoc,
      (d) => update({ palette: normalizePalette(d.data()?.colors) }),
      callbacks.onError,
    ),
  ];

  const saveItem = (name: string, { id, ...fields }: { id: string }) =>
    run(setDoc(doc(path(name), id), fields));

  const deleteWithTicks = (name: string, kind: 'habits' | 'weekly', id: string) => {
    const { days } = getData();
    const dates = datesWithTicks(days, kind, id);
    update({ days: withoutTicks(getData().days, kind, id) });
    for (let i = 0; i === 0 || i < dates.length; i += BATCH_SIZE) {
      const batch = writeBatch(db);
      if (i === 0) batch.delete(doc(path(name), id));
      for (const date of dates.slice(i, i + BATCH_SIZE)) {
        const notes = kind === 'weekly' && days[date]!.weeklyNotes?.[id] && { weeklyNotes: { [id]: deleteField() } };
        batch.set(doc(path('days'), date), { [kind]: { [id]: deleteField() }, ...notes }, { merge: true });
      }
      run(batch.commit());
    }
  };

  // Memory is updated first, so quick repeated taps always build on the latest state.
  return {
    isGuest: false,
    getData,
    subscribe: memory.subscribe,
    close: () => stop.forEach((s) => s()),
    saveHabit(habit) {
      update({ habits: upsert(getData().habits, habit) });
      saveItem('habits', habit);
    },
    saveWeeklyGoal(goal) {
      update({ weeklyGoals: upsert(getData().weeklyGoals, goal) });
      saveItem('weeklyGoals', goal);
    },
    saveGoal(goal) {
      update(withGoal(getData(), goal));
      saveItem(listOfGoal(goal), goal);
    },
    saveDay(date, day) {
      const patch = dayPatch(getData().days[date] ?? EMPTY_DAY, day, deleteField);
      if (Object.keys(patch).length === 0) return;
      update({ days: { ...getData().days, [date]: day } });
      run(setDoc(doc(path('days'), date), patch, { merge: true }));
    },
    saveAccent(accent) {
      update({ accent });
      run(setDoc(appearanceDoc, { accent }));
    },
    savePalette(palette) {
      update({ palette });
      run(setDoc(paletteDoc, { colors: palette }));
    },
    saveOrder(list, positions) {
      update(withOrder(getData(), list, positions));
      const entries = Object.entries(positions);
      for (let i = 0; i < entries.length; i += BATCH_SIZE) {
        const batch = writeBatch(db);
        for (const [id, order] of entries.slice(i, i + BATCH_SIZE)) batch.update(doc(path(list), id), { order });
        run(batch.commit());
      }
    },
    deleteHabit(id) {
      update({ habits: without(getData().habits, id) });
      deleteWithTicks('habits', 'habits', id);
    },
    deleteWeeklyGoal(id) {
      update({ weeklyGoals: without(getData().weeklyGoals, id) });
      deleteWithTicks('weeklyGoals', 'weekly', id);
    },
    deleteGoal(goal) {
      update(withoutGoal(getData(), goal));
      run(deleteDoc(doc(path(listOfGoal(goal)), goal.id)));
    },
  };
}
