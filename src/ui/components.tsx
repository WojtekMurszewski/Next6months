import { useEffect, useRef, useState, type ReactNode } from 'react';
import { percent } from './format';

const PATHS = {
  check: 'M5 12.5l4.5 4.5L19 7.5',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  prev: 'M14.5 6l-6 6 6 6',
  next: 'M9.5 6l6 6-6 6',
  move: 'M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4',
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4',
  sun: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  moon: 'M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z',
  logout: 'M14 4H5v16h9M10 12h10M16.5 8.5L20 12l-3.5 3.5',
  year: 'M5 21V4M5 5h13l-3 4 3 4H5',
  today: 'M12 3a9 9 0 100 18 9 9 0 000-18zM8 12.3l2.8 2.8L16 9.8',
  week: 'M4 6h16v14H4zM4 10.5h16M8.5 3.5V7M15.5 3.5V7',
  summary: 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z',
};
export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

export function IconButton(props: {
  icon: IconName;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="icon-button"
      aria-label={props.label}
      title={props.label}
      onClick={props.onClick}
      disabled={props.disabled}
    >
      <Icon name={props.icon} />
    </button>
  );
}

export function ProgressBar({ ratio, label }: { ratio: number; label: string }) {
  return (
    <div
      className="progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(ratio * 100)}
    >
      <span style={{ width: percent(ratio) }} />
    </div>
  );
}

/** "‹ title ›" row used for weeks and months. */
export function Pager(props: {
  title: string;
  prevLabel: string;
  nextLabel: string;
  onPrev: () => void;
  onNext: () => void;
  prevDisabled?: boolean;
  nextDisabled?: boolean;
}) {
  return (
    <div className="pager">
      <IconButton icon="prev" label={props.prevLabel} onClick={props.onPrev} disabled={props.prevDisabled} />
      <h2 aria-live="polite">{props.title}</h2>
      <IconButton icon="next" label={props.nextLabel} onClick={props.onNext} disabled={props.nextDisabled} />
    </div>
  );
}

/** Shown to guests only; the owner already knows. */
export function GestureHint() {
  return <p className="hint">Dotknij ikony, aby edytować. Przytrzymaj wiersz, aby zmienić kolejność.</p>;
}

export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="add-button" onClick={onClick}>
      <Icon name="plus" /> {label}
    </button>
  );
}

/** Modal form. Closes on Esc, the Android back gesture and a tap outside. */
export function FormDialog(props: {
  title: string;
  onClose: () => void;
  onSubmit: () => void;
  canSubmit?: boolean;
  submitLabel?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={props.title}
      onClose={props.onClose}
      onPointerDown={(e) => {
        if (e.target === ref.current) ref.current.close();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (props.canSubmit === false) return;
          props.onSubmit();
          ref.current?.close();
        }}
      >
        <h2>{props.title}</h2>
        {props.children}
        <div className="dialog-actions">
          <button type="button" className="button" onClick={() => ref.current?.close()}>
            Anuluj
          </button>
          <button type="submit" className="button primary" disabled={props.canSubmit === false}>
            {props.submitLabel ?? 'Zapisz'}
          </button>
        </div>
        {props.footer}
      </form>
    </dialog>
  );
}

export function NameField(props: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="field">
      <span>{props.label}</span>
      <input
        type="text"
        value={props.value}
        maxLength={80}
        autoComplete="off"
        onChange={(e) => props.onChange(e.target.value)}
      />
    </label>
  );
}

export function NumberField(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  const [text, setText] = useState(String(props.value));
  const set = (v: number) => {
    const next = Math.min(props.max, Math.max(props.min, Math.round(v) || props.min));
    setText(String(next));
    props.onChange(next);
  };
  return (
    <div className="field">
      <span>{props.label}</span>
      <div className="stepper">
        <IconButton icon="minus" label="Mniej" onClick={() => set(props.value - 1)} disabled={props.value <= props.min} />
        <input
          type="text"
          inputMode="numeric"
          aria-label={props.label}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            const v = Number(e.target.value);
            if (Number.isInteger(v) && v >= props.min && v <= props.max) props.onChange(v);
          }}
          onBlur={() => set(text.trim() === '' ? props.value : Number(text))}
        />
        <IconButton icon="plus" label="Więcej" onClick={() => set(props.value + 1)} disabled={props.value >= props.max} />
      </div>
    </div>
  );
}

/** For use inside a FormDialog: asks once more, then acts and closes the dialog. */
export function ConfirmButton(props: {
  label: string;
  confirmLabel: string;
  hint: string;
  onConfirm: () => void;
}) {
  const [asking, setAsking] = useState(false);
  return (
    <div className="confirm">
      {asking && <p role="alert">{props.hint}</p>}
      <button
        type="button"
        className={asking ? 'button danger is-asking' : 'button danger'}
        onClick={(e) => {
          if (!asking) return setAsking(true);
          props.onConfirm();
          e.currentTarget.closest('dialog')?.close();
        }}
      >
        {asking ? props.confirmLabel : props.label}
      </button>
    </div>
  );
}
