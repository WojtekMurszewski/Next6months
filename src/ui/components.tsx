import { createContext, useContext, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { closeDialog, isClosing } from './closeDialog';
import { percent } from './format';

const PATHS = {
  check: 'M5 12.5l4.5 4.5L19 7.5',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  prev: 'M14.5 6l-6 6 6 6',
  next: 'M9.5 6l6 6-6 6',
  settings:
    'M9.67 4.14a2.34 2.34 0 0 1 4.66 0 2.34 2.34 0 0 0 3.32 1.91 2.34 2.34 0 0 1 2.33 4.03 2.34 2.34 0 0 0 0 3.84 2.34 2.34 0 0 1-2.33 4.03 2.34 2.34 0 0 0-3.32 1.91 2.34 2.34 0 0 1-4.66 0 2.34 2.34 0 0 0-3.32-1.91 2.34 2.34 0 0 1-2.33-4.03 2.34 2.34 0 0 0 0-3.84 2.34 2.34 0 0 1 2.33-4.03 2.34 2.34 0 0 0 3.32-1.91M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  close: 'M6 6l12 12M18 6L6 18',
  move: 'M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4',
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4',
  year: 'M5 21V4M5 5h13l-3 4 3 4H5',
  month: 'M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z',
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

export const HeaderContext = createContext<HTMLElement | null>(null);

/** Draws a part of the screen inside the app's header, under the title. */
export function InHeader({ children }: { children: ReactNode }) {
  const header = useContext(HeaderContext);
  return header && createPortal(children, header);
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

/**
 * Click handler for a whole row: opens editing unless a control inside was used.
 * Rows also contain an edit button, so keyboard and screen reader users can reach it.
 */
export function editOnClick(onEdit: () => void) {
  return (e: MouseEvent<HTMLElement>) => {
    if (!(e.target as Element).closest('button, summary')) onEdit();
  };
}

/** Shown to guests only; the owner already knows. */
export function GestureHint() {
  return <p className="hint">Dotknij, aby edytować. Przytrzymaj, aby przesunąć.</p>;
}

/** Only a plus; the label is for screen readers. */
export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="add-button" aria-label={label} title={label} onClick={onClick}>
      <Icon name="plus" />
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
  children?: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (ref.current?.open) return;
    ref.current?.showModal();
    // No field is focused, so the phone keyboard stays hidden.
    ref.current?.focus();
  }, []);
  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-label={props.title}
      onClose={(e) => {
        // React also passes on the event from a dialog opened inside this one.
        if (e.target === ref.current) props.onClose();
      }} onCancel={(e) => {
        // Esc and the Android back gesture; the event also bubbles from other elements.
        if (e.target !== ref.current) return;
        e.preventDefault();
        void closeDialog(ref.current);
      }}
      onPointerDown={(e) => {
        if (e.target === ref.current) void closeDialog(ref.current);
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          // A second Enter while closing must not save twice.
          if (isClosing(ref.current) || props.canSubmit === false) return;
          props.onSubmit();
          void closeDialog(ref.current);
        }}
      >
        <h2>{props.title}</h2>
        {props.children}
        <div className="dialog-actions">
          <button type="button" className="button" onClick={() => void closeDialog(ref.current)}>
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

/** Panel from the bottom, only to look at: × on the left, no saving. */
export function Sheet(props: { title: string; subtitle: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (ref.current?.open) return;
    ref.current?.showModal();
    ref.current?.focus();
  }, []);
  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      className="sheet"
      aria-label={`${props.title}, ${props.subtitle}`}
      onClose={props.onClose}
      onCancel={(e) => {
        e.preventDefault();
        void closeDialog(ref.current);
      }}
      onPointerDown={(e) => {
        if (e.target === ref.current) void closeDialog(ref.current);
      }}
    >
      <div className="panel-head">
        <IconButton icon="close" label="Zamknij" onClick={() => void closeDialog(ref.current)} />
        <div>
          <h2>{props.title}</h2>
          <p>{props.subtitle}</p>
        </div>
        {/* Keeps the title in the middle. */}
        <span />
      </div>
      <div className="panel-body">{props.children}</div>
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

/** Full-screen form for creating or editing an item. Leaving with × discards the changes. */
export function EditorScreen(props: {
  /** Full name for screen readers, e.g. "Edytuj nawyk". */
  label: string;
  isNew: boolean;
  /** Small line under the heading. */
  subtitle?: string;
  canSubmit: boolean;
  onClose: () => void;
  onSubmit: () => void;
  children: ReactNode;
}) {
  const { isNew } = props;
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (ref.current?.open) return;
    ref.current?.showModal();
    // A new item starts with its name; otherwise the phone keyboard stays hidden.
    if (isNew) ref.current?.querySelector('input')?.focus();
    else ref.current?.focus();
  }, [isNew]);
  return (
    <dialog ref={ref} tabIndex={-1} className="editor" aria-label={props.label} onClose={(e) => {
        // React also passes on the event from a dialog opened inside this one.
        if (e.target === ref.current) props.onClose();
      }} onCancel={(e) => {
        // Esc and the Android back gesture; the event also bubbles from other elements.
        if (e.target !== ref.current) return;
        e.preventDefault();
        void closeDialog(ref.current);
      }}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          // A second Enter while closing must not save twice.
          if (isClosing(ref.current) || !props.canSubmit) return;
          props.onSubmit();
          void closeDialog(ref.current);
        }}
      >
        <div className="editor-head">
          <IconButton icon="close" label="Zamknij bez zapisywania" onClick={() => void closeDialog(ref.current)} />
          <div>
            <h2>{isNew ? 'Utwórz' : 'Edytuj'}</h2>
            {props.subtitle && <p>{props.subtitle}</p>}
          </div>
        </div>
        {props.children}
        <div className="editor-save">
          <button type="submit" className="button primary" disabled={!props.canSubmit}>
            Zapisz
          </button>
        </div>
      </form>
    </dialog>
  );
}

/** For use inside a dialog: asks once more, then acts and closes the dialog. */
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
          void closeDialog(e.currentTarget.closest('dialog'));
        }}
      >
        {asking ? props.confirmLabel : props.label}
      </button>
    </div>
  );
}
