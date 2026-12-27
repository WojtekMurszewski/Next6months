import { useState } from 'react';
import { newId } from '../data/store';
import { yearOf } from '../logic/dates';
import { reorder } from '../logic/order';
import type { DateStr, YearGoal, YearGoalEntry } from '../logic/types';
import { progress } from '../logic/weekly';
import {
  MAX_BOXES, MAX_YEAR_TARGET, clampYearTarget, entryDateRange, isCompleted, isValidEntryDate,
  newEntry, removeEntry, saveEntry, yearRange,
} from '../logic/yearly';
import { AppearancePicker, ItemIcon } from '../ui/AppearancePicker';
import { appearanceOf, tint } from '../ui/appearance';
import {
  AddButton, ConfirmButton, GestureHint, EditorScreen, FormDialog, Icon, IconButton, InHeader, NameField, NumberField, ProgressBar, editOnClick,
} from '../ui/components';
import { closeDialog } from '../ui/closeDialog';
import { longDate, shortDate } from '../ui/format';
import { useStore } from '../ui/hooks';
import { SortableItem, SortableList } from '../ui/Sortable';
import { YearStrip } from '../ui/YearStrip';

export function YearScreen({ today }: { today: DateStr }) {
  const { store, data } = useStore();
  const [year, setYear] = useState(yearOf(today));
  const [editing, setEditing] = useState<YearGoal | 'new' | null>(null);
  const [openEntry, setOpenEntry] = useState<{ goal: YearGoal; entry: YearGoalEntry } | null>(null);

  // Fixed while the screen is open, so that deleting goals does not move the strip.
  const [{ min, max }] = useState(() => yearRange(data.yearGoals, today));
  const goals = data.yearGoals.filter((g) => g.year === year);
  const active = goals.filter((g) => !isCompleted(g));
  const completed = goals.filter(isCompleted);
  const started = entryDateRange(year, today) !== null;

  const addTick = (goal: YearGoal) => {
    const entry = newEntry(goal, newId(), today);
    if (entry) setOpenEntry({ goal, entry });
  };
  const goalTint = (goal: YearGoal) => tint(appearanceOf(goal, 'year').color);
  const renderGoal = (goal: YearGoal) => (
    <>
      <div className="goal-head">
        <button
          type="button"
          className="icon-button"
          aria-label={`Edytuj: ${goal.title}`}
          title="Edytuj"
          onClick={() => setEditing(goal)}
        >
          <ItemIcon item={goal} kind="year" />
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
            entry.note ? setOpenEntry({ goal, entry }) : store.saveYearGoal(removeEntry(goal, entry.id))
          }
          onOpen={(entry) => setOpenEntry({ goal, entry })}
        />
      )}
    </>
  );

  return (
    <>
      <InHeader>
        <YearStrip current={yearOf(today)} min={min} max={max} onChange={setYear} />
      </InHeader>
      {!started && <p className="hint">Cele można już dodawać. Odznaczanie ruszy 1 stycznia {year}.</p>}
      {goals.length === 0 && <p className="empty">Nie ma jeszcze celów na {year} rok.</p>}
      <SortableList
        ids={active.map((g) => g.id)}
        onReorder={(ids) => store.saveOrder('yearGoals', reorder(data.yearGoals, ids))}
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
      {completed.length > 0 && (
        <section>
          <h2>Ukończone</h2>
          <ul className="list">
            {completed.map((goal) => (
              <li
                key={goal.id}
                className="goal tinted"
                style={goalTint(goal)}
                onClick={editOnClick(() => setEditing(goal))}
              >
                {renderGoal(goal)}
              </li>
            ))}
          </ul>
        </section>
      )}
      {goals.length > 0 && store.isGuest && <GestureHint />}
      <AddButton label={`Dodaj cel na ${year}`} onClick={() => setEditing('new')} />

      {editing && (
        <YearGoalDialog
          goal={editing === 'new' ? null : editing}
          year={year}
          today={today}
          onClose={() => setEditing(null)}
        />
      )}
      {openEntry && <EntryDialog {...openEntry} today={today} onClose={() => setOpenEntry(null)} />}
    </>
  );
}

interface EntriesProps {
  goal: YearGoal;
  disabled: boolean;
  onAdd: () => void;
  onOpen: (entry: YearGoalEntry) => void;
}

function EntryBox({ goal, entry, onOpen }: Pick<EntriesProps, 'goal' | 'onOpen'> & { entry: YearGoalEntry }) {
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

function Counter(props: EntriesProps & { onRemove: (entry: YearGoalEntry) => void }) {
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

/** Asks for the date and an optional note of a new tick, or changes an existing one. */
function EntryDialog(props: { goal: YearGoal; entry: YearGoalEntry; today: DateStr; onClose: () => void }) {
  const { entry, today } = props;
  const { store } = useStore();
  const goal = store.getData().yearGoals.find((g) => g.id === props.goal.id) ?? props.goal;
  const [isNew] = useState(() => !goal.entries.some((e) => e.id === entry.id));
  const [date, setDate] = useState(entry.date);
  const [note, setNote] = useState(entry.note ?? '');
  const range = entryDateRange(goal.year, today);
  const valid = isValidEntryDate(date, goal.year, today);
  return (
    <FormDialog
      title={goal.title}
      onClose={props.onClose}
      onSubmit={() => store.saveYearGoal(saveEntry(goal, { id: entry.id, date, note }, today))}
      canSubmit={valid}
      submitLabel={isNew ? 'Odznacz' : 'Zapisz'}
      footer={!isNew && (
        <button
          type="button"
          className="button danger"
          onClick={(e) => {
            store.saveYearGoal(removeEntry(goal, entry.id));
            void closeDialog(e.currentTarget.closest('dialog'));
          }}
        >
          Usuń odznaczenie
        </button>
      )}
    >
      <label className="field">
        <span>Data</span>
        <input type="date" value={date} min={range?.min} max={range?.max} onChange={(e) => setDate(e.target.value)} />
      </label>
      {!valid && <p className="error">Wybierz dzień z {goal.year} roku, nie późniejszy niż dziś.</p>}
      <label className="field">
        <span>Notatka (nieobowiązkowa)</span>
        <textarea rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
    </FormDialog>
  );
}

function YearGoalDialog(props: { goal: YearGoal | null; year: number; today: DateStr; onClose: () => void }) {
  const { year } = props;
  const { store, data } = useStore();
  // Ticks can change while the editor is open, so always start from the latest version.
  const goal = data.yearGoals.find((g) => g.id === props.goal?.id) ?? props.goal;
  const [openEntry, setOpenEntry] = useState<YearGoalEntry | null>(null);
  const entries = goal?.entries.length ?? 0;
  const [title, setTitle] = useState(goal?.title ?? '');
  const [target, setTarget] = useState(goal?.target ?? 1);
  const [look, setLook] = useState(() => appearanceOf(goal, 'year'));
  return (
    <>
      <EditorScreen
        label={goal ? 'Edytuj cel roczny' : 'Utwórz cel roczny'}
        isNew={!goal}
        subtitle={`Cel na ${year}`}
        onClose={props.onClose}
        onSubmit={() =>
          store.saveYearGoal({
            ...(goal ?? { id: newId(), year, entries: [] }),
            ...look,
            title: title.trim(),
            target: clampYearTarget(target, entries),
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
          max={MAX_YEAR_TARGET}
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
            onConfirm={() => store.deleteYearGoal(goal.id)}
          />
        )}
      </EditorScreen>
      {goal && openEntry && (
        <EntryDialog goal={goal} entry={openEntry} today={props.today} onClose={() => setOpenEntry(null)} />
      )}
    </>
  );
}
