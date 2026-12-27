import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { addMonths, monthDays, monthOf, toDateStr, weekdayOf } from '../logic/dates';
import type { DateStr } from '../logic/types';
import { closeDialog, isClosing } from './closeDialog';
import { Icon, IconButton } from './components';
import { WEEKDAYS, dayNumber, dayTitle, longDate, mediumDate, monthName, monthTitle } from './format';

const FAR_FUTURE = '2099-12-31';

interface Limits {
  min: DateStr;
  max?: DateStr;
  /** Why some days cannot be chosen; shown in the calendar. */
  note?: string;
  /** Label of having no date at all; without it a date is required. */
  emptyLabel?: string;
}

/** A button with the chosen date, which opens a calendar. Only allowed days can be chosen. */
export function DateField(props: Limits & {
  label: string;
  value: DateStr | null;
  onChange: (date: DateStr | null) => void;
}) {
  const { label, value } = props;
  const [open, setOpen] = useState(false);
  return (
    <div className="field">
      <span>{label}</span>
      <button
        type="button"
        className="date-button"
        aria-haspopup="dialog"
        aria-label={`${label}: ${value ? longDate(value) : props.emptyLabel}`}
        onClick={() => setOpen(true)}
      >
        <Icon name="week" />
        {value ? mediumDate(value) : props.emptyLabel}
      </button>
      {open && <Calendar {...props} onClose={() => setOpen(false)} />}
    </div>
  );
}

function Calendar(props: Limits & {
  label: string;
  value: DateStr | null;
  onChange: (date: DateStr | null) => void;
  onClose: () => void;
}) {
  const { value, min, max = FAR_FUTURE, emptyLabel } = props;
  const ref = useRef<HTMLDialogElement>(null);
  const today = toDateStr(new Date());
  const [month, setMonth] = useState(() => {
    const start = value ?? today;
    return monthOf(start < min ? min : start > max ? max : start);
  });
  /** Choosing a month of a year, for dates far away. */
  const [months, setMonths] = useState(false);
  const year = month.slice(0, 4);
  const [first, last] = [monthOf(min), monthOf(max)];

  useEffect(() => {
    if (ref.current?.open) return;
    ref.current?.showModal();
    ref.current?.focus();
  }, []);

  const pick = (date: DateStr | null) => {
    if (isClosing(ref.current)) return;
    props.onChange(date);
    void closeDialog(ref.current);
  };
  const move = (direction: 1 | -1) => {
    const next = addMonths(month, months ? 12 * direction : direction);
    setMonth(next < first ? first : next > last ? last : next);
  };

  return createPortal(
    <dialog
      ref={ref}
      tabIndex={-1}
      className="sheet date-panel"
      aria-label={props.label}
      onClose={props.onClose}
      onCancel={(e) => {
        if (e.target !== ref.current) return;
        e.preventDefault();
        void closeDialog(ref.current);
      }}
      onPointerDown={(e) => {
        if (e.target === ref.current) void closeDialog(ref.current);
      }}
    >
      <p className="date-label">{props.label}</p>
      <div className="date-head">
        <IconButton
          icon="prev"
          label={months ? 'Poprzedni rok' : 'Poprzedni miesiąc'}
          disabled={months ? year <= first.slice(0, 4) : month <= first}
          onClick={() => move(-1)}
        />
        <button
          type="button"
          className="date-title"
          aria-expanded={months}
          aria-label={`${months ? year : monthTitle(month)}. ${months ? 'Pokaż dni' : 'Wybierz miesiąc'}`}
          onClick={() => setMonths(!months)}
        >
          {months ? year : monthTitle(month)}
          <Icon name="next" />
        </button>
        <IconButton
          icon="next"
          label={months ? 'Następny rok' : 'Następny miesiąc'}
          disabled={months ? year >= last.slice(0, 4) : month >= last}
          onClick={() => move(1)}
        />
      </div>
      {months ? (
        <div className="date-grid is-months">
          {Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={value !== null && m === monthOf(value)}
              disabled={m < first || m > last}
              onClick={() => {
                setMonth(m);
                setMonths(false);
              }}
            >
              {monthName(m)}
            </button>
          ))}
        </div>
      ) : (
        <div className="date-grid">
          {WEEKDAYS.map((d) => <span key={d} className="day-name" aria-hidden="true">{d}</span>)}
          {monthDays(month).map((date, i) => (
            <button
              key={date}
              type="button"
              style={i === 0 ? { gridColumnStart: weekdayOf(date) + 1 } : undefined}
              aria-label={dayTitle(date)}
              aria-pressed={date === value}
              aria-current={date === today ? 'date' : undefined}
              disabled={date < min || date > max}
              onClick={() => pick(date)}
            >
              {dayNumber(date)}
            </button>
          ))}
        </div>
      )}
      {props.note && <p className="hint">{props.note}</p>}
      <div className={emptyLabel ? 'dialog-actions' : undefined}>
        <button type="button" className="button" onClick={() => void closeDialog(ref.current)}>Anuluj</button>
        {emptyLabel && (
          <button type="button" className="button" onClick={() => pick(null)}>{emptyLabel}</button>
        )}
      </div>
    </dialog>,
    document.body,
  );
}
