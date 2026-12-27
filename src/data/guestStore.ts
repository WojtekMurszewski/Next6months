import type { AppData } from '../logic/types';
import { createMemory, upsert, without, withoutTicks } from './memory';
import type { DataStore } from './store';

/** Memory only: everything is gone after a reload. */
export function createGuestStore(initial: AppData): DataStore {
  const { getData, subscribe, update } = createMemory(initial);
  return {
    getData,
    subscribe,
    saveHabit: (habit) => update({ habits: upsert(getData().habits, habit) }),
    saveWeeklyGoal: (goal) => update({ weeklyGoals: upsert(getData().weeklyGoals, goal) }),
    saveYearGoal: (goal) => update({ yearGoals: upsert(getData().yearGoals, goal) }),
    saveDay: (date, day) => update({ days: { ...getData().days, [date]: day } }),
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
    deleteYearGoal: (id) => update({ yearGoals: without(getData().yearGoals, id) }),
  };
}
