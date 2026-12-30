import { useState } from 'react';
import { createPortal } from 'react-dom';
import { newId } from '../data/store';
import { reorder } from '../logic/order';
import type { AppData, DateStr, Goal, GoalEntry } from '../logic/types';
import { progress } from '../logic/weekly';
import {
  MAX_BOXES, MAX_TARGET, clampTarget, entryDateRange, isCompleted, newEntry, periodOfGoal,
  removeEntry, saveEntry, type GoalPeriod,
} from '../logic/goals';
import { AppearancePicker, ItemIcon } from '../ui/AppearancePicker';
import { appearanceOf, tint } from '../ui/appearance';
import { Cat } from '../ui/Cat';
import { Celebration, nextCat, type Success } from '../ui/Celebration';
import { Confetti } from '../ui/Confetti';
import {
  AddButton, ConfirmButton, GestureHint, EditorScreen, Icon, IconButton, NameField, NumberField, ProgressBar, editOnClick,
} from '../ui/components';
import { longDate, monthTitle, shortDate } from '../ui/format';
import { EntryDialog } from '../ui/EntryDialog';
import { useStore } from '../ui/hooks';
import { SortableItem, SortableList } from '../ui/Sortable';

type Kind = 'year' | 'month';

/** "2026" or "grudzień 2026" */
const periodName = (period: GoalPeriod) => (period.length === 4 ? period : monthTitle(period).toLowerCase());

/** Goals of one year or month: the screens "Rok" and "Miesiąc" under their headers. */
export function GoalList({ kind, period, today }: { kind: Kind; period: GoalPeriod; today: DateStr }) {
  const { store, data } = useStore();
  const [editing, setEditing] = useState<Goal | 'new' | null>(null);
  const [openEntry, setOpenEntry] = useState<{ goal: Goal; entry: GoalEntry } | null>(null);

  /** A tick just added; the id makes the next one start anew. */
  const [success, setSuccess] = useState<{ id: string; cheer: Success | null } | null>(null);

  const list = kind === 'year' ? 'yearGoals' : 'monthGoals';
  const all: Goal[] = data[list];
  const goals = all.filter((g) => periodOfGoal(g) === period);
  const active = goals.filter((g) => !isCompleted(g));
  const completed = goals.filter(isCompleted);
  const started = entryDateRange(period, today) !== null;

  const addTick = (goal: Goal) => {
    const entry = newEntry(goal, newId(), today);
    if (entry) setOpenEntry({ goal, entry });
  };
  const goalTint = (goal: Goal) => tint(appearanceOf(goal, kind).color);
  const renderGoal = (goal: Goal) => (
    <>
      <div className="goal-head">
        <button
          type="button"
          className="icon-button"
          aria-label={`Edytuj: ${goal.title}`}
          title="Edytuj"
          onClick={() => setEditing(goal)}
        >
          <ItemIcon item={goal} kind={kind} />
        </button>
        <h3>{goal.title}</h3>
        <span className="count">{goal.entries.length} z {goal.target}</span>
      </div>
      <ProgressBar ratio={progress(goal.entries.length, goal.target)} label={`Postęp: ${goal.title}`} />
      {goal.target <= MAX_BOXES ? (
        <Boxes
          goal={goal}
          disabled={!started}
          onAdd={() => addTick(goal)}
          onOpen={(entry) => setOpenEntry({ goal, entry })}
        />
      ) : (
        <Counter
          goal={goal}
          disabled={!started}
          onAdd={() => addTick(goal)}
          onRemove={(entry) =>
            // A note is not thrown away by a single tap.
            entry.note ? setOpenEntry({ goal, entry }) : store.saveGoal(removeEntry(goal, entry.id))
          }
          onOpen={(entry) => setOpenEntry({ goal, entry })}
        />
      )}
    </>
  );

  return (
    <>
      {goals.length === 0 && <Cat pose={kind} />}
      <SortableList
        ids={active.map((g) => g.id)}
        onReorder={(ids) => store.saveOrder(list, reorder(all, ids))}
      >
        {active.map((goal) => (
          <SortableItem
            key={goal.id}
            id={goal.id}
            className="goal tinted"
            style={goalTint(goal)}
            onEdit={() => setEditing(goal)}
          >
            {renderGoal(goal)}
          </SortableItem>
        ))}
      </SortableList>
      {goals.length > 0 && store.isGuest && <GestureHint />}
      <AddButton label={`Dodaj cel na ${periodName(period)}`} onClick={() => setEditing('new')} />
      {completed.length > 0 && (
        <section>
          <h2 className="divider">Ukończone</h2>
          <ul className="list">
            {completed.map((goal) => (
              <li
                key={goal.id}
                className="goal is-completed tinted"
                style={goalTint(goal)}
                onClick={editOnClick(() => setEditing(goal))}
              >
                {renderGoal(goal)}
              </li>
            ))}
          </ul>
        </section>
      )}

      {editing && (
        <GoalDialog
          goal={editing === 'new' ? null : editing}
          kind={kind}
          period={period}
          today={today}
          onClose={() => setEditing(null)}
        />
      )}
      {openEntry && (
        <GoalEntryDialog
          {...openEntry}
          today={today}
          onAdded={(goal) =>
            setSuccess({
              id: openEntry.entry.id,
              // Cats only for yearly goals, so that they stay special.
              cheer:
                kind === 'year'
                  ? { title: goal.title, count: goal.entries.length, target: goal.target, cat: nextCat() }
                  : null,
            })
          }
          onClose={() => setOpenEntry(null)}
        />
      )}
      {success?.cheer && <Celebration key={success.id} success={success.cheer} onClose={() => setSuccess(null)} />}
      {success && !success.cheer && createPortal(
        <Confetti key={success.id} pieces={36} from={{ x: 0.5, y: 0.7 }} onDone={() => setSuccess(null)} />,
        document.body,
      )}
    </>
  );
}

interface EntriesProps {
  goal: Goal;
  disabled: boolean;
  onAdd: () => void;
  onOpen: (entry: GoalEntry) => void;
}

function EntryBox({ goal, entry, onOpen }: Pick<EntriesProps, 'goal' | 'onOpen'> & { entry: GoalEntry }) {
  return (
    <button
      type="button"
      className="box is-done"
      aria-label={`${goal.title}, ${longDate(entry.date)}${entry.note ? `, ${entry.note}` : ''}. Zmień lub usuń`}
      onClick={() => onOpen(entry)}
    >
      <Icon name="check" />
      <small>{shortDate(entry.date)}</small>
    </button>
  );
}

function Boxes({ goal, disabled, onAdd, onOpen }: EntriesProps) {
  return (
    <div className="boxes">
      {goal.entries.map((entry) => (
        <EntryBox key={entry.id} goal={goal} entry={entry} onOpen={onOpen} />
      ))}
      {Array.from({ length: Math.max(0, goal.target - goal.entries.length) }, (_, i) => (
        <button
          key={`empty-${i}`}
          type="button"
          className="box"
          aria-label={`Odznacz: ${goal.title}`}
          disabled={disabled}
          onClick={onAdd}
        />
      ))}
    </div>
  );
}

function Counter(props: EntriesProps & { onRemove: (entry: GoalEntry) => void }) {
  const { goal, disabled } = props;
  const last = goal.entries.at(-1);
  return (
    <>
      <div className="stepper">
        <IconButton
          icon="minus"
          label={`Usuń ostatnie odznaczenie: ${goal.title}`}
          disabled={!last}
          onClick={() => last && props.onRemove(last)}
        />
        <output>{goal.entries.length}</output>
        <IconButton
          icon="plus"
          label={`Odznacz: ${goal.title}`}
          disabled={disabled || goal.entries.length >= goal.target}
          onClick={props.onAdd}
        />
      </div>
      {last && (
        <details>
          <summary>Daty odznaczeń</summary>
          <div className="boxes">
            {goal.entries.map((entry) => (
              <EntryBox key={entry.id} goal={goal} entry={entry} onOpen={props.onOpen} />
            ))}
          </div>
        </details>
      )}
    </>
  );
}

/** Ticks can change while a window is open, so it always works on the latest version. */
const latest = (data: AppData, goal: Goal): Goal =>
  [...data.yearGoals, ...data.monthGoals].find((g) => g.id === goal.id) ?? goal;

function GoalEntryDialog(props: { goal: Goal; entry: GoalEntry; today: DateStr; onAdded?: (goal: Goal) => void; onClose: () => void }) {
  const { entry, today } = props;
  const { store } = useStore();
  const goal = latest(store.getData(), props.goal);
  const [isNew] = useState(() => !goal.entries.some((e) => e.id === entry.id));
  return (
    <EntryDialog
      title={goal.title}
      date={entry.date}
      note={entry.note}
      range={entryDateRange(periodOfGoal(goal), today)}
      onSave={(date, note) => {
        const saved = saveEntry(goal, { id: entry.id, date, note }, today);
        store.saveGoal(saved);
        if (isNew && saved !== goal) props.onAdded?.(saved);
      }}
      onRemove={isNew ? undefined : () => store.saveGoal(removeEntry(goal, entry.id))}
      onClose={props.onClose}
    />
  );
}

function GoalDialog(props: { goal: Goal | null; kind: Kind; period: GoalPeriod; today: DateStr; onClose: () => void }) {
  const { kind, period } = props;
  const { store, data } = useStore();
  const goal = props.goal && latest(data, props.goal);
  const [openEntry, setOpenEntry] = useState<GoalEntry | null>(null);
  const entries = goal?.entries.length ?? 0;
  const [title, setTitle] = useState(goal?.title ?? '');
  const [target, setTarget] = useState(goal?.target ?? 1);
  const [look, setLook] = useState(() => appearanceOf(goal, kind));
  return (
    <>
      <EditorScreen
        label={`${goal ? 'Edytuj' : 'Utwórz'} cel ${kind === 'year' ? 'roczny' : 'miesięczny'}`}
        isNew={!goal}
        subtitle={`Cel na ${periodName(period)}`}
        onClose={props.onClose}
        onSubmit={() =>
          store.saveGoal({
            ...(goal ?? { id: newId(), entries: [], ...(kind === 'year' ? { year: Number(period) } : { month: period }) }),
            ...look,
            title: title.trim(),
            target: clampTarget(target, entries),
          })
        }
        canSubmit={title.trim() !== ''}
      >
        <NameField label="Nazwa" value={title} onChange={setTitle} />
        <AppearancePicker value={look} onChange={setLook} />
        <NumberField
          label="Liczba powtórzeń (1–100)"
          value={target}
          min={Math.max(1, entries)}
          max={MAX_TARGET}
          onChange={setTarget}
        />
        {entries > 1 && <p className="hint">Nie mniej niż {entries}, bo tyle jest już odznaczeń.</p>}
        {goal && goal.entries.length > 0 && (
          <fieldset className="field">
            <legend>Odznaczenia</legend>
            <ul className="list">
              {goal.entries.map((entry) => (
                <li key={entry.id}>
                  <button type="button" className="entry" onClick={() => setOpenEntry(entry)}>
                    <time dateTime={entry.date}>{shortDate(entry.date)}</time>
                    <span className={entry.note ? undefined : 'is-empty'}>{entry.note ?? 'Bez notatki'}</span>
                  </button>
                </li>
              ))}
            </ul>
          </fieldset>
        )}
        {goal && (
          <ConfirmButton
            label="Usuń cel"
            confirmLabel="Tak, usuń na zawsze"
            hint="Cel zniknie razem ze wszystkimi odznaczeniami. Tego nie da się cofnąć."
            onConfirm={() => store.deleteGoal(goal)}
          />
        )}
      </EditorScreen>
      {goal && openEntry && (
        <GoalEntryDialog goal={goal} entry={openEntry} today={props.today} onClose={() => setOpenEntry(null)} />
      )}
    </>
  );
}
