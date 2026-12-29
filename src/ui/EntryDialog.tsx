import { useState } from 'react';
import type { DateStr } from '../logic/types';
import { closeDialog } from './closeDialog';
import { FormDialog } from './components';
import { DateField } from './DateField';

/** Asks for the date and an optional note of a new tick, or changes an existing one. */
export function EntryDialog(props: {
  title: string;
  date: DateStr;
  note?: string;
  range: { min: DateStr; max: DateStr } | null;
  /** Why some dates cannot be chosen. */
  rangeNote?: string;
  onSave: (date: DateStr, note: string) => void;
  /** Only for a tick that already exists. */
  onRemove?: () => void;
  onClose: () => void;
}) {
  const { range, onRemove } = props;
  const [date, setDate] = useState(props.date);
  const [note, setNote] = useState(props.note ?? '');
  return (
    <FormDialog
      title={props.title}
      onClose={props.onClose}
      onSubmit={() => props.onSave(date, note)}
      submitLabel={onRemove ? 'Zapisz' : 'Odznacz'}
      footer={onRemove && (
        <button
          type="button"
          className="button danger"
          onClick={(e) => {
            onRemove();
            void closeDialog(e.currentTarget.closest('dialog'));
          }}
        >
          Usuń odznaczenie
        </button>
      )}
    >
      {range && (
        <DateField
          label="Data"
          value={date}
          min={range.min}
          max={range.max}
          note={props.rangeNote}
          onChange={(d) => d && setDate(d)}
        />
      )}
      <label className="field">
        <span>Notatka (nieobowiązkowa)</span>
        <textarea rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
    </FormDialog>
  );
}
