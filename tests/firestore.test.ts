import {
  assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection, deleteDoc, doc, getDoc, getDocs, setDoc, type Firestore,
} from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFirestoreStore, type FirestoreStore } from '../src/data/firestoreStore';
import { createHabit } from '../src/logic/habits';
import { DEFAULT_PALETTE } from '../src/logic/palette';
import { createWeeklyGoal } from '../src/logic/weekly';

let env: RulesTestEnvironment;
const as = (uid: string) => env.authenticatedContext(uid).firestore() as unknown as Firestore;
const anonymous = () => env.unauthenticatedContext().firestore() as unknown as Firestore;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-next6months',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore() as unknown as Firestore;
    await setDoc(doc(db, 'allowed/owner'), {});
    await setDoc(doc(db, 'allowed/second'), {});
    await setDoc(doc(db, 'users/owner/days/2026-12-24'), { note: 'private' });
  });
});
afterAll(() => env.cleanup());

describe('security rules', () => {
  it('let an allowed owner use only their own data', async () => {
    const day = 'users/owner/days/2026-12-24';
    await assertSucceeds(getDoc(doc(as('owner'), day)));
    await assertSucceeds(getDocs(collection(as('owner'), 'users/owner/days')));
    await assertSucceeds(setDoc(doc(as('owner'), 'users/owner/habits/a'), { name: 'a' }));
    await assertSucceeds(deleteDoc(doc(as('owner'), day)));
  });
  it('keep out other owners, unlisted accounts and anonymous users', async () => {
    for (const db of [as('second'), as('stranger'), anonymous()]) {
      await assertFails(getDoc(doc(db, 'users/owner/days/2026-12-24')));
      await assertFails(getDocs(collection(db, 'users/owner/days')));
      await assertFails(setDoc(doc(db, 'users/owner/days/2026-12-24'), { note: 'x' }));
      await assertFails(deleteDoc(doc(db, 'users/owner/days/2026-12-24')));
    }
  });
  it('give an unlisted account no space of its own', async () => {
    await assertFails(getDocs(collection(as('stranger'), 'users/stranger/days')));
    await assertFails(setDoc(doc(as('stranger'), 'users/stranger/days/2026-12-24'), { note: 'x' }));
  });
  it('let a user read only their own entry on the list', async () => {
    await assertSucceeds(getDoc(doc(as('owner'), 'allowed/owner')));
    await assertSucceeds(getDoc(doc(as('stranger'), 'allowed/stranger')));
    await assertFails(getDoc(doc(as('stranger'), 'allowed/owner')));
    await assertFails(getDoc(doc(anonymous(), 'allowed/owner')));
    await assertFails(getDocs(collection(as('owner'), 'allowed')));
  });
  it('let nobody change the list', async () => {
    await assertFails(setDoc(doc(as('stranger'), 'allowed/stranger'), {}));
    await assertFails(setDoc(doc(as('owner'), 'allowed/stranger'), {}));
    await assertFails(deleteDoc(doc(as('owner'), 'allowed/owner')));
  });
  it('block every other path', async () => {
    await assertFails(getDoc(doc(as('owner'), 'other/doc')));
    await assertFails(setDoc(doc(as('owner'), 'other/doc'), {}));
  });
});

describe('firestore store', () => {
  const open = (db: Firestore, uid = 'owner') =>
    new Promise<FirestoreStore>((resolve, reject) => {
      const store = createFirestoreStore(db, uid, { onReady: () => resolve(store), onError: reject });
    });
  const read = async (path: string) => (await getDoc(doc(as('owner'), path))).data();

  it('saves everything and reads it back in a new session', async () => {
    const store = await open(as('owner'));
    const habit = { ...createHabit('h', 'Woda', [0, 1], '2026-12-24'), icon: 'water', color: 'blue' };
    const goal = createWeeklyGoal('g', 'Bieg', 3, '2026-12-24');
    const yearGoal = { id: 'y', year: 2026, title: 'Rysy', target: 1, entries: [{ id: 'e', date: '2026-07-01' }] };
    store.saveHabit(habit);
    store.saveWeeklyGoal(goal);
    const monthGoal = { id: 'm', month: '2026-12', title: 'Kino', target: 1, entries: [{ id: 'e', date: '2026-12-01', note: 'x' }] };
    store.saveGoal(yearGoal);
    store.saveGoal(monthGoal);
    store.saveDay('2026-12-23', { habits: { h: true }, weekly: { g: 2 }, note: 'n' });
    await vi.waitFor(async () => expect(await read('users/owner/days/2026-12-23')).toBeDefined());
    store.close();

    const again = await open(as('owner'));
    expect(again.getData()).toMatchObject({
      habits: [habit],
      weeklyGoals: [goal],
      yearGoals: [yearGoal],
      monthGoals: [monthGoal],
      days: { '2026-12-23': { habits: { h: true }, weekly: { g: 2 }, note: 'n' } },
    });
    again.deleteGoal(monthGoal);
    await vi.waitFor(async () => expect(await read('users/owner/monthGoals/m')).toBeUndefined());
    expect(await read('users/owner/yearGoals/y')).toBeDefined();
    again.close();
  });

  it('merges changes made to one day on two devices', async () => {
    const path = 'users/owner/days/2026-12-23';
    const [phone, laptop] = [await open(as('owner')), await open(as('owner'))];
    phone.saveDay('2026-12-23', { habits: { a: true }, weekly: {}, note: '' });
    laptop.saveDay('2026-12-23', { habits: { b: true }, weekly: {}, note: 'x' });
    await vi.waitFor(async () =>
      expect(await read(path)).toEqual({ habits: { a: true, b: true }, note: 'x' }),
    );
    await vi.waitFor(() => expect(phone.getData().days['2026-12-23']?.habits).toEqual({ a: true, b: true }));
    phone.saveDay('2026-12-23', { habits: { b: true }, weekly: {}, note: 'x' });
    await vi.waitFor(async () => expect((await read(path))?.habits).toEqual({ b: true }));
    // Notes of weekly goals are lists; those of another goal stay.
    phone.saveDay('2026-12-23', { habits: { b: true }, weekly: { g: 2, r: 1 }, weeklyNotes: { g: ['', 'x'], r: ['y'] }, note: 'x' });
    await vi.waitFor(async () => expect((await read(path))?.weeklyNotes).toEqual({ g: ['', 'x'], r: ['y'] }));
    phone.saveDay('2026-12-23', { habits: { b: true }, weekly: { g: 1, r: 1 }, weeklyNotes: { r: ['y'] }, note: 'x' });
    await vi.waitFor(async () => expect(await read(path)).toMatchObject({ weekly: { g: 1, r: 1 }, weeklyNotes: { r: ['y'] } }));
    phone.close();
    laptop.close();
  });

  it('deletes an item with its ticks and keeps the rest of the day', async () => {
    const store = await open(as('owner'));
    store.saveHabit(createHabit('h', 'h', [0], '2026-12-01'));
    store.saveWeeklyGoal(createWeeklyGoal('g', 'g', 1, '2026-12-01'));
    store.saveDay('2026-12-23', { habits: { h: true, other: true }, weekly: { g: 1 }, weeklyNotes: { g: ['x'] }, note: 'n' });
    store.deleteHabit('h');
    store.deleteWeeklyGoal('g');
    expect(store.getData()).toMatchObject({ habits: [], weeklyGoals: [] });
    await vi.waitFor(async () =>
      expect(await read('users/owner/days/2026-12-23')).toEqual({ habits: { other: true }, weekly: {}, weeklyNotes: {}, note: 'n' }),
    );
    expect(await read('users/owner/habits/h')).toBeUndefined();
    expect(await read('users/owner/weeklyGoals/g')).toBeUndefined();
    store.close();
  });

  it('saves the order without touching other fields', async () => {
    const store = await open(as('owner'));
    store.saveHabit(createHabit('a', 'A', [0], '2026-12-01'));
    store.saveHabit(createHabit('b', 'B', [0], '2026-12-01'));
    store.saveOrder('habits', { a: 1, b: 0 });
    await vi.waitFor(async () =>
      expect(await read('users/owner/habits/a')).toMatchObject({ name: 'A', order: 1 }),
    );
    expect(await read('users/owner/habits/b')).toMatchObject({ name: 'B', order: 0 });
    store.close();
  });

  it('saves the palette for the next session and uses the default one before that', async () => {
    const store = await open(as('owner'));
    expect(store.getData().palette).toEqual(DEFAULT_PALETTE);
    store.savePalette(['#123456', '#abcdef']);
    await vi.waitFor(async () =>
      expect(await read('users/owner/settings/palette')).toEqual({ colors: ['#123456', '#abcdef'] }),
    );
    store.close();
    const again = await open(as('owner'));
    await vi.waitFor(() => expect(again.getData().palette).toEqual(['#123456', '#abcdef']));
    again.close();
    await assertFails(getDoc(doc(as('second'), 'users/owner/settings/palette')));
  });

  it('saves the app colour and has it before the app starts', async () => {
    const store = await open(as('owner'));
    expect(store.getData().accent).toBe('green');
    store.saveAccent('#7fb0ff');
    await vi.waitFor(async () =>
      expect(await read('users/owner/settings/appearance')).toEqual({ accent: '#7fb0ff' }),
    );
    store.close();
    const again = await open(as('owner'));
    expect(again.getData().accent).toBe('#7fb0ff');
    again.close();
  });

  it('reports a denied account instead of staying silent', async () => {
    await expect(open(as('stranger'), 'stranger')).rejects.toThrow();
  });
});
