import { useState } from 'react';
import { datesWithTicks } from '../data/memory';
import { newId } from '../data/store';
import { addDays, isEditable, weekStartOf, weekdayOf } from '../logic/dates';
import {
  archiveHabit, changeSchedule, changeStart, closeDay, createHabit, cycleHabit, dayStatus, isDone, isMarked, plannedHabits,
  type DayStatus,
} from '../logic/habits';
import { reorder } from '../logic/order';
import { changeEnd } from '../logic/period';
import type { DateStr, Habit } from '../logic/types';
import { AppearancePicker, IconTile } from '../ui/AppearancePicker';
import { appearanceOf, tint } from '../ui/appearance';
import {
  AddButton, ConfirmButton, EditorScreen, GestureHint, InHeader, Icon, NameField, editOnClick,
} from '../ui/components';
import { WEEKDAYS, WEEKDAYS_LONG, dayNumber, dayTitle, longDate } from '../ui/format';
import { useStore } from '../ui/hooks';
import { NoteField } from '../ui/NoteField';
import { PeriodFields, periodOf } from '../ui/PeriodFields';
import { SortableItem, SortableList } from '../ui/Sortable';
import { WeekStrip } from '../ui/WeekStrip';
import { useOldDayGuard } from '../ui/useOldDayGuard';

const STATUS_LABEL: Record<DayStatus, string> = {
  all: 'wszystko zrobione',
  settled: 'wszystko zaznaczone, nie wszystko się udało',
  open: 'nie wszystko zaznaczone',
  unplanned: 'brak nawyków',
};

export function TodayScreen({ today }: { today: DateStr }) {
  const { store, data } = useStore();
  const [selected, setSelected] = useState(today);
  const [editing, setEditing] = useState<Habit | 'new' | null>(null);

  const isFuture = !isEditable(selected, today);
  const isToday = selected === today;
  const oldDay = useOldDayGuard(today);
  const locked = oldDay.isLocked(selected);
  const planned = plannedHabits(data.habits, selected);
  const doneCount = planned.filter((h) => isDone(data.days, h.id, selected)).length;
  // Habits not scheduled today still need a way to be edited.
  const others = isToday
    ? data.habits.filter((h) => !planned.includes(h) && (!h.archivedFrom || h.archivedFrom > today))
    : [];

  const select = (date: DateStr) => {
    if (date !== selected) oldDay.reset();
    setSelected(date);
  };
  const mark = (habit: Habit) =>
    oldDay.guard(selected, () =>
      store.saveDay(selected, cycleHabit(store.getData().days[selected], habit, selected, today)),
    );
  const close = () =>
    oldDay.guard(selected, () =>
      store.saveDay(selected, closeDay(store.getData().days[selected], data.habits, selected, today)),
    );

  return (
    <>
      {/* Swiping only looks around; the selected day changes when another one is tapped. */}
      <InHeader>
        <WeekStrip
          thisWeek={weekStartOf(today)}
          renderDay={(date) => {
            const future = !isEditable(date, today);
            const status = future ? 'future' : dayStatus(data.habits, data.days, date);
            return (
              <button
                key={date}
                type="button"
                className="day"
              aria-current={date === today ? 'date' : undefined}
                aria-pressed={date === selected}
                aria-label={status === 'future' ? dayTitle(date) : `${dayTitle(date)}, ${STATUS_LABEL[status]}`}
                onClick={() => select(date)}
              >
                <span className="day-name">{WEEKDAYS[weekdayOf(date)]}</span>
                <span className={`day-mark ${status}`}>{(status === 'all' || status === 'settled') && <Icon name="check" />}</span>
                <span className="day-number">{dayNumber(date)}</span>
              </button>
            );
          }}
        />
      </InHeader>

      <section>
        <div className="section-head">
          <h2>{isToday ? 'Nawyki na dziś' : dayTitle(selected)}</h2>
          {planned.length > 0 && !isFuture && <span className="count">{doneCount} z {planned.length}</span>}
        </div>
        {locked && (
          <p className="hint">
            Starszy dzień jest zabezpieczony przed przypadkową zmianą.{' '}
            <button type="button" className="link" onClick={() => oldDay.guard(selected, () => {})}>
              Odblokuj
            </button>
          </p>
        )}
        {isFuture && planned.length > 0 && (
          <p className="hint">To plan na ten dzień. Odznaczysz go, gdy nadejdzie.</p>
        )}
        {planned.length === 0 && <p className="empty">Na ten dzień nie ma zaplanowanych nawyków.</p>}
        <SortableList
          ids={planned.map((h) => h.id)}
          disabled={!isToday}
          onReorder={(ids) => store.saveOrder('habits', reorder(data.habits, ids))}
        >
          {planned.map((habit) => {
            const done = isDone(data.days, habit.id, selected);
            const failed = !done && isMarked(data.days, habit.id, selected);
            return (
              <SortableItem
                key={habit.id}
                id={habit.id}
                className="habit tinted"
                style={tint(appearanceOf(habit, 'habit').color)}
                onEdit={() => setEditing(habit)}
              >
                <IconTile
                  item={habit}
                  kind="habit"
                  name={habit.name}
                  onEdit={() => setEditing(habit)}
                />
                <span className="name">{habit.name}</span>
                <button
                  type="button"
                  role="checkbox"
                  className={failed ? 'habit-toggle is-failed' : 'habit-toggle'}
                  aria-label={failed ? `${habit.name}, nie udało się` : habit.name}
                  aria-checked={done}
                  disabled={isFuture}
                  onClick={() => mark(habit)}
                >
                  <span className="tick"><Icon name={failed ? 'close' : 'check'} /></span>
                </button>
              </SortableItem>
            );
          })}
        </SortableList>
        {!isFuture && dayStatus(data.habits, data.days, selected) === 'open' && (
          <button
            type="button"
            className="button close-day"
            title="Niezaznaczone nawyki dostaną ×"
            onClick={close}
          >
            Zamknij dzień
          </button>
        )}
        {isToday && store.isGuest && (
          <p className="hint">
            Dotknij pola raz: udało się, drugi raz: nie udało się. „Zamknij dzień” oznacza resztę jako ×.
          </p>
        )}
        {isToday && store.isGuest && <GestureHint />}
        {others.length > 0 && (
          <>
            <h3>W inne dni</h3>
            <ul className="list">
              {others.map((habit) => (
                <li
                  key={habit.id}
                  className="habit is-other tinted"
                  style={tint(appearanceOf(habit, 'habit').color)}
                  onClick={editOnClick(() => setEditing(habit))}
                >
                  <IconTile item={habit} kind="habit" name={habit.name} onEdit={() => setEditing(habit)} />
                  <span className="name">
                    {habit.name}
                    <small>{describeDays(habit.schedule.at(-1)?.days ?? [])}</small>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
        {isToday && <AddButton label="Dodaj nawyk" onClick={() => setEditing('new')} />}
      </section>

      {!isFuture && (
        <section>
          <h2><label htmlFor="note">Notatka</label></h2>
          <NoteField
            key={selected}
            date={selected}
            today={today}
            locked={locked}
            onLockedClick={() => oldDay.guard(selected, () => {})}
          />
        </section>
      )}

      {oldDay.dialog}
      {editing && (
        <HabitDialog
          habit={editing === 'new' ? null : editing}
          today={today}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function describeDays(days: number[]): string {
  return days.length === 7 ? 'codziennie' : days.map((d) => WEEKDAYS[d]).join(', ');
}

function HabitDialog(props: { habit: Habit | null; today: DateStr; onClose: () => void }) {
  const { habit, today } = props;
  const { store, data } = useStore();
  const initialDays = habit?.schedule.at(-1)?.days ?? [0, 1, 2, 3, 4, 5, 6];
  const [name, setName] = useState(habit?.name ?? '');
  const [days, setDays] = useState(initialDays);
  const [look, setLook] = useState(() => appearanceOf(habit, 'habit'));
  const [saved] = useState(() => periodOf(habit, today));
  const [period, setPeriod] = useState(saved);
  const tickDates = habit ? datesWithTicks(data.days, 'habits', habit.id) : [];
  const markedToday = habit !== null && isMarked(data.days, habit.id, today);

  const archiveDate = markedToday ? addDays(today, 1) : today;

  const save = () => {
    const trimmed = name.trim();
    if (!habit) return store.saveHabit(changeEnd({ ...createHabit(newId(), trimmed, days, period.start), ...look }, period.end));
    const renamed = { ...habit, ...look, name: trimmed };
    const sameDays = days.join() === initialDays.join();
    const scheduled = sameDays ? renamed : changeSchedule(renamed, days, today, markedToday);
    const started = period.start === saved.start ? scheduled : changeStart(scheduled, period.start);
    store.saveHabit(period.end === saved.end ? started : changeEnd(started, period.end));
  };

  return (
    <EditorScreen
      label={habit ? 'Edytuj nawyk' : 'Utwórz nawyk'}
      isNew={!habit}
      onClose={props.onClose}
      onSubmit={save}
      canSubmit={name.trim() !== '' && days.length > 0}
    >
      <NameField label="Nazwa" value={name} onChange={setName} />
      <AppearancePicker value={look} onChange={setLook} />
      <fieldset className="field">
        <legend>Dni tygodnia</legend>
        <div className="weekday-picker">
          {WEEKDAYS.map((label, d) => (
            <button
              key={label}
              type="button"
              aria-pressed={days.includes(d)}
              aria-label={WEEKDAYS_LONG[d]}
              onClick={() =>
                setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort((a, b) => a - b))
              }
            >
              {label}
            </button>
          ))}
        </div>
        <button type="button" className="link" onClick={() => setDays([0, 1, 2, 3, 4, 5, 6])} disabled={days.length === 7}>
          Zaznacz codziennie
        </button>
      </fieldset>
      {habit && <p className="hint">Zmiana dni działa od {markedToday && !days.includes(weekdayOf(today)) ? 'jutra' : 'dziś'}. Historia zostaje bez zmian.</p>}
      <PeriodFields value={period} saved={saved} tickDates={tickDates} today={today} onChange={setPeriod} />
      {habit && (
        <div className="dialog-extra">
          {habit.archivedFrom && habit.archivedFrom <= archiveDate ? (
            <p className="hint">
              {habit.archivedFrom > today ? 'Od jutra w archiwum.' : `W archiwum od ${longDate(habit.archivedFrom)}.`}{' '}
              Wróci na listę, gdy ustawisz „Do kiedy” na „Bez końca”.
            </p>
          ) : (
            <ConfirmButton
              label="Archiwizuj"
              confirmLabel="Tak, archiwizuj"
              hint={`Nawyk zniknie od ${markedToday ? 'jutra' : 'dziś'}. Dotychczasowa historia zostanie. Żeby go przywrócić, otwórz go w dniu, w którym był na liście.`}
              onConfirm={() => store.saveHabit(archiveHabit(habit, today, markedToday))}
            />
          )}
          <ConfirmButton
            label="Usuń nawyk"
            confirmLabel="Tak, usuń na zawsze"
            hint="Nawyk zniknie razem z całą historią odznaczeń. Tego nie da się cofnąć."
            onConfirm={() => store.deleteHabit(habit.id)}
          />
        </div>
      )}
    </EditorScreen>
  );
}
