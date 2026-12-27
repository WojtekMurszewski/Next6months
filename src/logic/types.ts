/** Local calendar day, "YYYY-MM-DD". Compares correctly as a string. */
export type DateStr = string;
/** Local calendar month, "YYYY-MM". */
export type MonthStr = string;

export interface ScheduleEntry {
  from: DateStr;
  /** Weekdays, 0 = Monday … 6 = Sunday. */
  days: number[];
}

export interface Habit {
  id: string;
  name: string;
  schedule: ScheduleEntry[];
  activeFrom: DateStr;
  /** First day on which the habit is no longer active. */
  archivedFrom?: DateStr;
}

export interface TargetEntry {
  from: DateStr;
  target: number;
}

export interface WeeklyGoal {
  id: string;
  name: string;
  targets: TargetEntry[];
  activeFrom: DateStr;
  /** Monday of the first week in which the goal is no longer active. */
  archivedFrom?: DateStr;
}

export interface YearGoalEntry {
  id: string;
  date: DateStr;
}

export interface YearGoal {
  id: string;
  year: number;
  title: string;
  target: number;
  entries: YearGoalEntry[];
}

export interface Day {
  habits: Record<string, true>;
  weekly: Record<string, number>;
  note: string;
}

export type Days = Record<DateStr, Day>;

export interface AppData {
  habits: Habit[];
  weeklyGoals: WeeklyGoal[];
  yearGoals: YearGoal[];
  days: Days;
}

export const EMPTY_DAY: Day = { habits: {}, weekly: {}, note: '' };
