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
  /** Key from ui/appearance.ts; missing in older items. */
  icon?: string;
  /** "#rrggbb", or a colour name in older items. */
  color?: string;
  /** Position set by dragging, see order.ts. */
  order?: number;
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
  /** Key from ui/appearance.ts; missing in older items. */
  icon?: string;
  /** "#rrggbb", or a colour name in older items. */
  color?: string;
  /** Position set by dragging, see order.ts. */
  order?: number;
  targets: TargetEntry[];
  activeFrom: DateStr;
  /** Monday of the first week in which the goal is no longer active. */
  archivedFrom?: DateStr;
}

/** One tick of a yearly or monthly goal. */
export interface GoalEntry {
  id: string;
  date: DateStr;
  /** E.g. the title of the book; missing when empty. */
  note?: string;
}

interface GoalBase {
  id: string;
  title: string;
  /** Key from ui/appearance.ts; missing in older items. */
  icon?: string;
  /** "#rrggbb", or a colour name in older items. */
  color?: string;
  /** Position set by dragging, see order.ts. */
  order?: number;
  target: number;
  entries: GoalEntry[];
}

export interface YearGoal extends GoalBase {
  year: number;
}

export interface MonthGoal extends GoalBase {
  month: MonthStr;
}

/** Both kinds work the same way, each within its own period. */
export type Goal = YearGoal | MonthGoal;

export interface Day {
  /** true = done, false = marked as failed, missing = not marked yet. */
  habits: Record<string, boolean>;
  /** Number of ticks by goal. */
  weekly: Record<string, number>;
  /** Notes of these ticks, in the same order, "" without one. Missing when no tick has a note. */
  weeklyNotes?: Record<string, string[]>;
  note: string;
}

export type Days = Record<DateStr, Day>;

export interface AppData {
  habits: Habit[];
  weeklyGoals: WeeklyGoal[];
  yearGoals: YearGoal[];
  monthGoals: MonthGoal[];
  days: Days;
  /** Colours offered when choosing one, "#rrggbb"; items do not refer to it. */
  palette: string[];
  /** Colour of the app itself: a name from ui/appearance.ts or "#rrggbb". */
  accent: string;
}

export const DEFAULT_ACCENT = 'green';

export const EMPTY_DAY: Day = { habits: {}, weekly: {}, note: '' };
