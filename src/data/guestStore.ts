import type { AppData } from '../logic/types';
import { createMemory, upsert, withGoal, withOrder, without, withoutGoal, withoutTicks } from './memory';
import type { DataStore } from './store';

/** Memory only: everything is gone after a reload. */
export function createGuestStore(initial: AppData): DataStore {
  const { getData, subscribe, update } = createMemory(initial);
  return {
    isGuest: true,
    getData,
    subscribe,
    saveHabit: (habit) => update({ habits: upsert(getData().habits, habit) }),
    saveWeeklyGoal: (goal) => update({ weeklyGoals: upsert(getData().weeklyGoals, goal) }),
    saveGoal: (goal) => update(withGoal(getData(), goal)),
    saveDay: (date, day) => update({ days: { ...getData().days, [date]: day } }),
    saveAccent: (accent) => update({ accent }),
    savePalette: (palette) => update({ palette }),
    saveOrder: (list, positions) => update(withOrder(getData(), list, positions)),
    deleteHabit: (id) =>
      update({
        habits: without(getData().habits, id),
        days: withoutTicks(getData().days, 'habits', id),
      }),
    deleteWeeklyGoal: (id) =>
      update({
        weeklyGoals: without(getData().weeklyGoals, id),
        days: withoutTicks(getData().days, 'weekly', id),
      }),
    deleteGoal: (goal) => update(withoutGoal(getData(), goal)),
  };
}
