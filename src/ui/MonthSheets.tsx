import type { ReactNode } from 'react';
import { monthDays, monthOf, weekDays, weekStartOf, weekdayOf } from '../logic/dates';
import { isActiveOn } from '../logic/habits';
import { weekResult } from '../logic/report';
import { cellState, habitMonth, monthWeeks, streaks, weeklyMonth, type MonthResult } from '../logic/stats';
import type { DateStr, Days, Habit, MonthStr, WeeklyGoal } from '../logic/types';
import { ticksInWeek } from '../logic/weekly';
import { ItemIcon } from './AppearancePicker';
import { appearanceOf, tint, type ItemKind } from './appearance';
import { Sheet } from './components';
import { WEEKDAYS, changeText, dayNumber, dayTitle, daysText, monthTitle, percent } from './format';

const CELL_LABEL = {
  done: 'zrobione',
  missed: 'niezrobione',
  open: 'jeszcze do zrobienia',
  off: 'nie zaplanowano',
};

interface Props {
  days: Days;
  month: MonthStr;
  today: DateStr;
  onClose: () => void;
}

/** The whole month of one habit. Only to look at; ticking stays on the screen Dziś. */
export function HabitSheet({ habit, days, month, today, onClose }: Props & { habit: Habit }) {
  const { current, longest } = streaks([habit], days, today);
  const result = habitMonth([habit], days, month, today);
  return (
    <ItemSheet item={habit} kind="habit" month={month} onClose={onClose}>
      <div className="calendar">
        {WEEKDAYS.map((d) => <span key={d} className="calendar-head" aria-hidden="true">{d}</span>)}
        {monthDays(month).map((date, i) => {
          const state = cellState(habit, days, date, today);
          return (
            <span
              key={date}
              role="img"
              className={`cell ${state}`}
              style={i === 0 ? { gridColumnStart: weekdayOf(date) + 1 } : undefined}
              aria-label={`${dayTitle(date)}: ${CELL_LABEL[state]}`}
            >
              {dayNumber(date)}
            </span>
          );
        })}
      </div>
      <dl className="facts">
        <Fact label="W tym miesiącu" value={result.ratio === null ? '–' : percent(result.ratio)} />
        {/* An ended habit has no streak that could still go on. */}
        {isActiveOn(habit, today) && <Fact label="Obecna seria" value={daysText(current)} />}
        <Fact label="Najdłuższa seria" value={daysText(longest)} />
      </dl>
      <Change result={result} view="day" />
    </ItemSheet>
  );
}

/** The month of a weekly goal: every week is a row of its own, with its result at the end. */
export function WeeklyGoalSheet({ goal, days, month, today, onClose }: Props & { goal: WeeklyGoal }) {
  const result = weeklyMonth([goal], days, month, today);
  const weeks = monthWeeks(month).map((w) => weekResult(goal, { days }, w, today));
  // Same weeks as in the percentage: the current one counts only when it is done.
  const past = weeks.filter((w) => w.target !== null && (w.start !== weekStartOf(today) || w.done >= w.target));
  return (
    <ItemSheet item={goal} kind="weekly" month={month} onClose={onClose}>
      <div className="week-calendar">
        <div className="week-line is-head" aria-hidden="true">
          {WEEKDAYS.map((d) => <span key={d}>{d}</span>)}
        </div>
        {weeks.map((week) => {
          const ticks = ticksInWeek(days, goal.id, week.start);
          const isReached = week.target !== null && week.done >= week.target;
          return (
            <div key={week.start} className={isReached ? 'week-line is-reached' : 'week-line'}>
              {weekDays(week.start).map((date) => {
                const count = ticks.filter((t) => t.date === date).length;
                const label = `${dayTitle(date)}: ${count === 0 ? 'bez odznaczenia' : `odznaczenia: ${count}`}`;
                return (
                  <span
                    key={date}
                    role="img"
                    aria-label={label}
                    className={`${count > 0 ? 'cell done' : 'cell'}${monthOf(date) === month ? '' : ' is-outside'}`}
                  >
                    {dayNumber(date)}
                    {count > 1 && <small>×{count}</small>}
                  </span>
                );
              })}
              <strong>{week.target === null ? '–' : `${week.done}/${week.target}`}</strong>
            </div>
          );
        })}
      </div>
      <dl className="facts">
        <Fact label="W tym miesiącu" value={result.ratio === null ? '–' : percent(result.ratio)} />
        <Fact label="Zaliczone tygodnie" value={`${past.filter((w) => w.done >= w.target!).length} z ${past.length}`} />
      </dl>
      <Change result={result} view="week" />
    </ItemSheet>
  );
}

function ItemSheet(props: {
  item: { name: string; icon?: string; color?: string };
  kind: ItemKind;
  month: MonthStr;
  onClose: () => void;
  children: ReactNode;
}) {
  const { item, kind } = props;
  return (
    <Sheet title={item.name} subtitle={monthTitle(props.month)} onClose={props.onClose}>
      <div className="month-sheet tinted" style={tint(appearanceOf(item, kind).color)}>
        <span className="tile" aria-hidden="true"><ItemIcon item={item} kind={kind} /></span>
        {props.children}
      </div>
    </Sheet>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

const Change = ({ result, view }: { result: MonthResult; view: 'day' | 'week' }) =>
  result.change === null ? null : <p className="hint">{changeText(result.change, result.comparedFirst, view)}</p>;
