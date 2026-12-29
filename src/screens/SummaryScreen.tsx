import { useState } from 'react';
import { addMonths, monthDays, monthOf, weekdayOf } from '../logic/dates';
import { isActiveOn, isDone, isMarked, isPlannedOn } from '../logic/habits';
import type { DateStr, Days, Habit } from '../logic/types';
import { ItemIcon } from '../ui/AppearancePicker';
import { appearanceOf, tint } from '../ui/appearance';
import { Pager } from '../ui/components';
import { WEEKDAYS, dayNumber, dayTitle, monthTitle } from '../ui/format';
import { useStore } from '../ui/hooks';

const CELL_LABEL = {
  done: 'zrobione',
  missed: 'niezrobione',
  open: 'jeszcze do zrobienia',
  off: 'nie zaplanowano',
};

function cellState(habit: Habit, days: Days, date: DateStr, today: DateStr): keyof typeof CELL_LABEL {
  if (date > today || !isPlannedOn(habit, date)) return 'off';
  if (isDone(days, habit.id, date)) return 'done';
  return date === today && !isMarked(days, habit.id, date) ? 'open' : 'missed';
}

export function SummaryScreen({ today }: { today: DateStr }) {
  const { data } = useStore();
  const thisMonth = monthOf(today);
  const [month, setMonth] = useState(thisMonth);
  const [habitId, setHabitId] = useState('');

  const dates = monthDays(month);
  const firstMonth = monthOf(data.habits.map((h) => h.activeFrom).sort()[0] ?? today);
  const habits = data.habits.filter((h) => dates.some((d) => d <= today && isActiveOn(h, d)));
  const selected = habits.find((h) => h.id === habitId);

  return (
    <>
      <Pager
        title={monthTitle(month)}
        prevLabel="Poprzedni miesiąc"
        nextLabel="Następny miesiąc"
        onPrev={() => setMonth(addMonths(month, -1))}
        onNext={() => setMonth(addMonths(month, 1))}
        prevDisabled={month <= firstMonth}
        nextDisabled={month >= thisMonth}
      />
      {habits.length === 0 ? (
        <p className="empty">W tym miesiącu nie było nawyków.</p>
      ) : (
        <>
          <label className="field">
            <span>Pokaż</span>
            <select value={selected?.id ?? ''} onChange={(e) => setHabitId(e.target.value)}>
              <option value="">Wszystkie nawyki</option>
              {habits.map((h) => (
                <option key={h.id} value={h.id}>{h.name}</option>
              ))}
            </select>
          </label>
          {selected ? (
            <HabitCalendar habit={selected} days={data.days} dates={dates} today={today} />
          ) : (
            <ul className="list month-rows">
              {habits.map((h) => (
                <li key={h.id} className="tinted" style={tint(appearanceOf(h, 'habit').color)}>
                  <button type="button" onClick={() => setHabitId(h.id)}>
                    <ItemIcon item={h} kind="habit" />
                    <span className="name">{h.name}</span>
                  </button>
                  <div
                    className="month-row"
                    role="img"
                    aria-label={`Zrobione dni: ${dates.filter((d) => cellState(h, data.days, d, today) === 'done').length}`}
                  >
                    {dates.map((d) => (
                      <span key={d} className={`cell ${cellState(h, data.days, d, today)}`} />
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div
            className={selected ? 'legend tinted' : 'legend'}
            style={selected && tint(appearanceOf(selected, 'habit').color)}
          >
            <span><i className="cell done" /> zrobione</span>
            <span><i className="cell missed" /> niezrobione</span>
            <span><i className="cell off" /> bez planu</span>
          </div>
        </>
      )}
    </>
  );
}

function HabitCalendar(props: { habit: Habit; days: Days; dates: DateStr[]; today: DateStr }) {
  return (
    <div className="calendar tinted" style={tint(appearanceOf(props.habit, 'habit').color)}>
      {WEEKDAYS.map((d) => <span key={d} className="calendar-head">{d}</span>)}
      {props.dates.map((date, i) => {
        const state = cellState(props.habit, props.days, date, props.today);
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
  );
}
