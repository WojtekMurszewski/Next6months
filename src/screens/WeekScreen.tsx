import { useState } from 'react';
import { datesWithTicks } from '../data/memory';
import { newId } from '../data/store';
import { addDays, isEditable, weekStartOf, weekdayOf } from '../logic/dates';
import { reorder } from '../logic/order';
import { changeEnd } from '../logic/period';
import type { DateStr, WeeklyGoal } from '../logic/types';
import {
  archiveWeeklyGoal, changeTarget, changeTicks, createWeeklyGoal, isActiveInWeek, progress, targetInWeek,
  ticksInWeek, weekProgress,
} from '../logic/weekly';
import { AppearancePicker, IconTile } from '../ui/AppearancePicker';
import { appearanceOf, tint } from '../ui/appearance';
import {
  AddButton, ConfirmButton, EditorScreen, GestureHint, InHeader, Icon, NameField, NumberField, ProgressBar,
} from '../ui/components';
import { WEEKDAYS, dayNumber, dayTitle, longDate, percent } from '../ui/format';
import { useStore } from '../ui/hooks';
import { PeriodFields, periodOf } from '../ui/PeriodFields';
import { SortableItem, SortableList } from '../ui/Sortable';
import { WeekStrip } from '../ui/WeekStrip';
import { useOldDayGuard } from '../ui/useOldDayGuard';

const MAX_WEEKLY_TARGET = 21;

export function WeekScreen({ today }: { today: DateStr }) {
  const { store, data } = useStore();
  const thisWeek = weekStartOf(today);
  const [weekStart, setWeekStart] = useState(thisWeek);
  const [pickedDate, setPickedDate] = useState<DateStr | null>(null);
  const [editing, setEditing] = useState<WeeklyGoal | 'new' | null>(null);

  const isThisWeek = weekStart === thisWeek;
  const isFutureWeek = weekStart > thisWeek;
  const oldDay = useOldDayGuard(today);
  // Today in the current week, Sunday in earlier ones, unless the user picks another day.
  const date = pickedDate ?? (isThisWeek ? today : addDays(weekStart, 6));
  const goals = data.weeklyGoals.filter((g) => isActiveInWeek(g, weekStart));
  const total = weekProgress(goals, data.days, weekStart);

  const change = (goal: WeeklyGoal, delta: 1 | -1, on: DateStr) =>
    oldDay.guard(on, () =>
      store.saveDay(on, changeTicks(store.getData().days[on], goal, delta, on, today)),
    );
  const pickDate = (d: DateStr) => {
    if (d !== date) oldDay.reset();
    setPickedDate(d);
  };
  const showWeek = (start: DateStr) => {
    oldDay.reset();
    setPickedDate(null);
    setWeekStart(start);
  };

  return (
    <>
      <InHeader>
        <WeekStrip
          thisWeek={thisWeek}
          onChange={showWeek}
          renderDay={(d) => (
            <button
              key={d}
              type="button"
              className="day"
              aria-current={d === today ? 'date' : undefined}
              aria-pressed={d === date && !isFutureWeek}
              aria-label={dayTitle(d)}
              disabled={!isEditable(d, today)}
              onClick={() => pickDate(d)}
            >
              <span className="day-name">{WEEKDAYS[weekdayOf(d)]}</span>
              <span className="day-number">{dayNumber(d)}</span>
            </button>
          )}
        />
      </InHeader>
      {goals.length > 0 && (
        <p className="hint">
          {isFutureWeek
            ? 'To plan na ten tydzień. Odznaczysz go, gdy nadejdzie.'
            : `Odznaczam dla dnia: ${date === today ? 'dziś' : dayTitle(date).toLowerCase()}`}
        </p>
      )}
      {goals.length > 0 && !isFutureWeek && oldDay.isLocked(date) && (
        <p className="hint">Starszy dzień: przed zmianą aplikacja poprosi o potwierdzenie.</p>
      )}

      {goals.length > 0 && (
        <section className="week-total">
          <div className="section-head">
            <h2>Cały tydzień</h2>
            <strong className="big-number">{percent(total.ratio)}</strong>
          </div>
          <ProgressBar ratio={total.ratio} label="Postęp całego tygodnia" />
        </section>
      )}

      {goals.length === 0 && <p className="empty">W tym tygodniu nie ma celów.</p>}
      <SortableList
        ids={goals.map((g) => g.id)}
        disabled={!isThisWeek}
        onReorder={(ids) => store.saveOrder('weeklyGoals', reorder(data.weeklyGoals, ids))}
      >
        {goals.map((goal) => {
          const target = targetInWeek(goal, weekStart);
          const ticks = ticksInWeek(data.days, goal.id, weekStart);
          const missing = Math.max(0, target - ticks.length);
          return (
            <SortableItem
              key={goal.id}
              id={goal.id}
              className="goal is-weekly tinted"
              style={tint(appearanceOf(goal, 'weekly').color)}
              onEdit={() => setEditing(goal)}
            >
              <div className="goal-head">
                <IconTile
                  item={goal}
                  kind="weekly"
                  name={goal.name}
                  onEdit={() => setEditing(goal)}
                />
                <h3>{goal.name}</h3>
                <span className="count">{ticks.length} z {target}</span>
              </div>
              <ProgressBar ratio={progress(ticks.length, target)} label={`Postęp: ${goal.name}`} />
              <div className="boxes">
                {ticks.map((on, i) => (
                  <button
                    key={i}
                    type="button"
                    className={i < target ? 'box is-done' : 'box is-done is-extra'}
                    aria-label={`Cofnij odznaczenie: ${goal.name}, ${dayTitle(on)}`}
                    onClick={() => change(goal, -1, on)}
                  >
                    <Icon name="check" />
                    <small>{WEEKDAYS[weekdayOf(on)]}</small>
                  </button>
                ))}
                {Array.from({ length: missing }, (_, i) => (
                  <button
                    key={`empty-${i}`}
                    type="button"
                    className="box"
                    aria-label={`Odznacz: ${goal.name}`}
                    disabled={isFutureWeek}
                    onClick={() => change(goal, 1, date)}
                  />
                ))}
                {missing === 0 && (
                  <button
                    type="button"
                    className="box is-add"
                    aria-label={`Dodatkowe odznaczenie: ${goal.name}`}
                    onClick={() => change(goal, 1, date)}
                  >
                    <Icon name="plus" />
                  </button>
                )}
              </div>
            </SortableItem>
          );
        })}
      </SortableList>
      {isThisWeek && goals.length > 0 && store.isGuest && <GestureHint />}
      {isThisWeek && <AddButton label="Dodaj cel tygodniowy" onClick={() => setEditing('new')} />}

      {oldDay.dialog}
      {editing && (
        <WeeklyGoalDialog
          goal={editing === 'new' ? null : editing}
          today={today}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function WeeklyGoalDialog(props: { goal: WeeklyGoal | null; today: DateStr; onClose: () => void }) {
  const { goal, today } = props;
  const { store, data } = useStore();
  const thisWeek = weekStartOf(today);
  const initialTarget = goal ? targetInWeek(goal, thisWeek) : 3;
  const [name, setName] = useState(goal?.name ?? '');
  const [target, setTarget] = useState(initialTarget);
  const [look, setLook] = useState(() => appearanceOf(goal, 'weekly'));
  const hasTicks = goal !== null && ticksInWeek(data.days, goal.id, thisWeek).length > 0;
  const [saved] = useState(() => periodOf(goal, today, true));
  const [period, setPeriod] = useState(saved);
  const tickDates = goal ? datesWithTicks(data.days, 'weekly', goal.id) : [];
  const archiveDate = hasTicks ? addDays(thisWeek, 7) : thisWeek;

  const save = () => {
    const trimmed = name.trim();
    if (!goal) {
      const created = createWeeklyGoal(newId(), trimmed, target, period.start);
      return store.saveWeeklyGoal(changeEnd({ ...created, ...look }, period.end));
    }
    const renamed = { ...goal, ...look, name: trimmed };
    const targeted = target === initialTarget ? renamed : changeTarget(renamed, target, today);
    const started = period.start === saved.start ? targeted : { ...targeted, activeFrom: period.start };
    store.saveWeeklyGoal(period.end === saved.end ? started : changeEnd(started, period.end));
  };

  return (
    <EditorScreen
      label={goal ? 'Edytuj cel tygodniowy' : 'Utwórz cel tygodniowy'}
      isNew={!goal}
      onClose={props.onClose}
      onSubmit={save}
      canSubmit={name.trim() !== ''}
    >
      <NameField label="Nazwa" value={name} onChange={setName} />
      <AppearancePicker value={look} onChange={setLook} />
      <NumberField label="Ile razy w tygodniu" value={target} min={1} max={MAX_WEEKLY_TARGET} onChange={setTarget} />
      {goal && <p className="hint">Nowa liczba obowiązuje od tego tygodnia. Wcześniejsze zostają bez zmian.</p>}
      <PeriodFields value={period} saved={saved} tickDates={tickDates} today={today} weekly onChange={setPeriod} />
      {goal && (
        <div className="dialog-extra">
          {goal.archivedFrom && goal.archivedFrom <= archiveDate ? (
            <p className="hint">
              {goal.archivedFrom > thisWeek
                ? 'Od następnego tygodnia w archiwum.'
                : `W archiwum od ${longDate(goal.archivedFrom)}.`}{' '}
              Wróci na listę, gdy ustawisz „Do kiedy” na „Bez końca”.
            </p>
          ) : (
            <ConfirmButton
              label="Archiwizuj"
              confirmLabel="Tak, archiwizuj"
              hint={`Cel zniknie od ${hasTicks ? 'następnego' : 'tego'} tygodnia. Dotychczasowa historia zostanie. Żeby go przywrócić, otwórz go w tygodniu, w którym był na liście.`}
              onConfirm={() => store.saveWeeklyGoal(archiveWeeklyGoal(goal, today, data.days))}
            />
          )}
          <ConfirmButton
            label="Usuń cel"
            confirmLabel="Tak, usuń na zawsze"
            hint="Cel zniknie razem z odznaczeniami, także z poprzednich tygodni. Tego nie da się cofnąć."
            onConfirm={() => store.deleteWeeklyGoal(goal.id)}
          />
        </div>
      )}
    </EditorScreen>
  );
}
