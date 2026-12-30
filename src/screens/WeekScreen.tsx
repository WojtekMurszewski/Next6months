import { useState } from 'react';
import { datesWithTicks } from '../data/memory';
import { newId } from '../data/store';
import { addDays, weekStartOf, weekdayOf } from '../logic/dates';
import { reorder } from '../logic/order';
import { changeEnd } from '../logic/period';
import type { DateStr, Days, WeeklyGoal } from '../logic/types';
import {
  changeTarget, createWeeklyGoal, isActiveInWeek, progress, removeTick, saveTick, targetInWeek,
  tickRange, ticksInWeek, weekProgress, type WeeklyTick,
} from '../logic/weekly';
import { AppearancePicker, IconTile } from '../ui/AppearancePicker';
import { appearanceOf, tint } from '../ui/appearance';
import { Cat } from '../ui/Cat';
import {
  AddButton, ConfirmButton, EditorScreen, GestureHint, InHeader, Icon, NameField, NumberField, ProgressBar, editOnClick,
} from '../ui/components';
import { WEEKDAYS, dayTitle, longDate, percent } from '../ui/format';
import { EntryDialog } from '../ui/EntryDialog';
import { useStore } from '../ui/hooks';
import { PeriodFields, periodOf } from '../ui/PeriodFields';
import { SortableItem, SortableList } from '../ui/Sortable';
import { WeekRangeStrip } from '../ui/WeekRangeStrip';

const MAX_WEEKLY_TARGET = 21;

export function WeekScreen({ today }: { today: DateStr }) {
  const { store, data } = useStore();
  const thisWeek = weekStartOf(today);
  const [weekStart, setWeekStart] = useState(thisWeek);
  const [editing, setEditing] = useState<WeeklyGoal | 'new' | null>(null);
  /** The open window: a tick to change, or null for a new one. */
  const [ticking, setTicking] = useState<{ goal: WeeklyGoal; tick: WeeklyTick | null } | null>(null);

  const isThisWeek = weekStart === thisWeek;
  const range = tickRange(weekStart, today);
  const goals = data.weeklyGoals.filter((g) => isActiveInWeek(g, weekStart));
  // Goals starting later still need a way to be found and edited.
  const upcoming = isThisWeek ? data.weeklyGoals.filter((g) => g.activeFrom > addDays(thisWeek, 6)) : [];
  const total = weekProgress(goals, data.days, weekStart);

  const saveDays = (days: Days) => {
    for (const [date, day] of Object.entries(days)) store.saveDay(date, day);
  };

  return (
    <>
      <InHeader>
        <WeekRangeStrip thisWeek={thisWeek} onChange={setWeekStart} />
      </InHeader>
      {goals.length > 0 && (
        <section className="week-total">
          <div className="section-head">
            <h2>Cały tydzień</h2>
            <strong className="big-number">{percent(total.ratio)}</strong>
          </div>
          <ProgressBar ratio={total.ratio} label="Postęp całego tygodnia" />
        </section>
      )}

      {goals.length === 0 && <Cat pose="week" />}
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
                {ticks.map((tick, i) => (
                  <button
                    key={i}
                    type="button"
                    className={i < target ? 'box is-done' : 'box is-done is-extra'}
                    aria-label={`${goal.name}, ${dayTitle(tick.date)}${tick.note ? `, ${tick.note}` : ''}. Zmień lub usuń`}
                    onClick={() => setTicking({ goal, tick })}
                  >
                    <Icon name="check" />
                    <small>{WEEKDAYS[weekdayOf(tick.date)]}</small>
                  </button>
                ))}
                {Array.from({ length: missing }, (_, i) => (
                  <button
                    key={`empty-${i}`}
                    type="button"
                    className="box"
                    aria-label={`Odznacz: ${goal.name}`}
                    disabled={range === null}
                    onClick={() => setTicking({ goal, tick: null })}
                  />
                ))}
                {missing === 0 && (
                  <button
                    type="button"
                    className="box is-add"
                    aria-label={`Dodatkowe odznaczenie: ${goal.name}`}
                    onClick={() => setTicking({ goal, tick: null })}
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
      {upcoming.length > 0 && (
        <section>
          <h3>Zaczną się później</h3>
          <ul className="list">
            {upcoming.map((goal) => (
              <li
                key={goal.id}
                className="habit is-other tinted"
                style={tint(appearanceOf(goal, 'weekly').color)}
                onClick={editOnClick(() => setEditing(goal))}
              >
                <IconTile item={goal} kind="weekly" name={goal.name} onEdit={() => setEditing(goal)} />
                <span className="name">
                  {goal.name}
                  <small>{targetInWeek(goal, thisWeek)} × w tygodniu, od {longDate(weekStartOf(goal.activeFrom))}</small>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {weekStart >= thisWeek && <AddButton label="Dodaj cel tygodniowy" onClick={() => setEditing('new')} />}

      {ticking && range && (
        <EntryDialog
          title={ticking.goal.name}
          date={ticking.tick?.date ?? range.max}
          note={ticking.tick?.note}
          range={range}
          rangeNote="Można wybrać dzień z tego tygodnia, nie późniejszy niż dziś."
          onSave={(date, note) =>
            saveDays(saveTick(store.getData().days, ticking.goal, ticking.tick, date, note, today))
          }
          onRemove={
            ticking.tick ? () => saveDays(removeTick(store.getData().days, ticking.goal, ticking.tick!)) : undefined
          }
          onClose={() => setTicking(null)}
        />
      )}
      {editing && (
        <WeeklyGoalDialog
          goal={editing === 'new' ? null : editing}
          today={today}
          defaultStart={weekStart > today ? weekStart : today}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function WeeklyGoalDialog(props: { goal: WeeklyGoal | null; today: DateStr; defaultStart: DateStr; onClose: () => void }) {
  const { goal, today } = props;
  const { store, data } = useStore();
  const thisWeek = weekStartOf(today);
  const initialTarget = goal ? targetInWeek(goal, thisWeek) : 3;
  const [name, setName] = useState(goal?.name ?? '');
  const [target, setTarget] = useState(initialTarget);
  const [look, setLook] = useState(() => appearanceOf(goal, 'weekly'));
  const [saved] = useState(() => periodOf(goal, props.defaultStart, true));
  const [period, setPeriod] = useState(saved);
  const tickDates = goal ? datesWithTicks(data.days, 'weekly', goal.id) : [];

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
      <PeriodFields value={period} saved={saved} tickDates={tickDates} today={today} weekly onChange={setPeriod} />
      {goal && (
        <div className="dialog-extra">
          {saved.end && saved.end < today && (
            <p className="hint">
              Zakończony {longDate(saved.end)}
            </p>
          )}
          <ConfirmButton
            label="Usuń cel"
            confirmLabel="Tak, usuń na zawsze"
            hint="Cel zniknie razem z odznaczeniami, także z poprzednich tygodni. Tego nie da się cofnąć. Jeśli chcesz zachować historię, ustaw „Do kiedy”."
            onConfirm={() => store.deleteWeeklyGoal(goal.id)}
          />
        </div>
      )}
    </EditorScreen>
  );
}
