import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { hexToHsv, hsvToHex, parseHex, type Hsv } from '../logic/color';
import {
  DEFAULT_PALETTE, MAX_COLORS, MIN_COLORS, canAdd, normalizePalette, removeColor, replaceColor,
} from '../logic/palette';
import { COLORS, ICONS, tint, type Appearance, type ColorKey } from './appearance';
import { closeDialog, isClosing } from './closeDialog';
import { Icon, IconButton } from './components';
import { useStore } from './hooks';

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Older items keep a colour name with one shade per theme; start from the one on screen. */
function currentHex(color: string): string {
  if (!Object.hasOwn(COLORS, color)) return color;
  const dark = document.documentElement.dataset.theme === 'dark';
  return COLORS[color as ColorKey][dark ? 'dark' : 'light'];
}

/** Bottom sheet for choosing an item's colour and editing the palette. */
export function ColorPanel(props: {
  value: Appearance;
  onPick: (color: string) => void;
  onClose: () => void;
}) {
  const { store, data } = useStore();
  const ref = useRef<HTMLDialogElement>(null);
  const [hsv, setHsv] = useState(() => hexToHsv(currentHex(props.value.color)));
  const [touched, setTouched] = useState(false);
  const [hint, setHint] = useState('');
  /**
   * Set while the palette is being changed: a draft with the selected colour, and the
   * item's colour to come back to. When adding, the new colour is the last one in the draft.
   */
  const [edit, setEdit] = useState<{
    mode: 'add' | 'edit';
    colors: string[];
    index: number;
    before: Hsv;
  } | null>(null);
  const adding = edit?.mode === 'add';
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    if (ref.current?.open) return;
    ref.current?.showModal();
    ref.current?.focus();
  }, []);

  const hex = hsvToHex(hsv);
  const palette = edit?.colors ?? data.palette;
  const { Icon: Drawing } = ICONS[props.value.icon];

  const change = (next: Hsv) => {
    setHint('');
    setHsv(next);
    if (edit) setEdit({ ...edit, colors: replaceColor(edit.colors, edit.index, hsvToHex(next)) });
    else setTouched(true);
  };
  const choose = (index: number) => {
    setHint('');
    setRestoring(false);
    setHsv(hexToHsv(palette[index]!));
    if (edit) setEdit({ ...edit, index });
    else setTouched(true);
  };
  const startAdd = () => {
    setHint('');
    setEdit({ mode: 'add', colors: [...data.palette, hex], index: data.palette.length, before: hsv });
  };
  /** The new colour goes to the palette and is chosen for the item right away. */
  const finishAdd = () => {
    if (!edit) return;
    if (!canAdd(data.palette, hex)) return setHint('Ten kolor już jest w palecie. Zmień go niżej.');
    store.savePalette(normalizePalette(edit.colors));
    setTouched(true);
    setEdit(null);
  };

  const startEdit = () => {
    const index = Math.max(0, data.palette.indexOf(hex));
    setHint('');
    setEdit({ mode: 'edit', colors: data.palette, index, before: hsv });
    setHsv(hexToHsv(data.palette[index]!));
  };
  const endEdit = (save: boolean) => {
    if (!edit) return;
    if (save) store.savePalette(normalizePalette(edit.colors));
    setHint('');
    setHsv(edit.before);
    setEdit(null);
    setRestoring(false);
  };
  const remove = () => {
    if (!edit) return;
    const colors = removeColor(edit.colors, edit.index);
    const index = Math.min(edit.index, colors.length - 1);
    setEdit({ ...edit, colors, index });
    setHsv(hexToHsv(colors[index]!));
  };
  const restore = () => {
    if (!edit) return;
    if (!restoring) return setRestoring(true);
    setEdit({ ...edit, colors: DEFAULT_PALETTE, index: 0 });
    setHsv(hexToHsv(DEFAULT_PALETTE[0]!));
    setRestoring(false);
  };

  const cancel = () => (edit ? endEdit(false) : void closeDialog(ref.current));
  const confirm = () => {
    if (isClosing(ref.current)) return;
    if (touched) props.onPick(hex);
    void closeDialog(ref.current);
  };

  const title = adding ? 'Nowy kolor' : edit ? 'Edytuj paletę' : 'Kolor';

  return createPortal(
    <dialog
      ref={ref}
      tabIndex={-1}
      className="sheet color-panel"
      aria-label={title}
      onClose={props.onClose}
      onCancel={(e) => {
        if (e.target !== ref.current) return;
        e.preventDefault();
        cancel();
      }}
    >
      <div className="panel-head">
        <IconButton icon="close" label={adding ? 'Nie dodawaj koloru' : edit ? 'Odrzuć zmiany palety' : 'Anuluj wybór koloru'} onClick={cancel} />
        <h2>{title}</h2>
        {edit ? (
          <button type="button" className="panel-done" onClick={adding ? finishAdd : () => endEdit(true)}>
            {adding ? 'Dodaj' : 'Gotowe'}
          </button>
        ) : (
          <IconButton icon="check" label="Zatwierdź kolor" onClick={confirm} />
        )}
      </div>

      <div className="panel-body">
        <div className="tinted color-preview" style={tint(hex)}>
          <Drawing className="icon" aria-hidden="true" />
        </div>

        <div className="palette" role="group" aria-label="Paleta">
          {palette.map((color, i) => {
            const active = edit ? i === edit.index : color === hex;
            return (
              <button
                key={i}
                type="button"
                className="tinted"
                style={tint(color)}
                aria-label={`Kolor ${color}`}
                aria-pressed={active}
                disabled={adding && !active}
                onClick={() => choose(i)}
              >
                <span>{active && <Icon name={adding ? 'plus' : edit ? 'edit' : 'check'} />}</span>
              </button>
            );
          })}
          {!edit && palette.length < MAX_COLORS && (
            <button type="button" className="palette-add" aria-label="Dodaj własny kolor" onClick={startAdd}>
              <span><Icon name="plus" /></span>
            </button>
          )}
        </div>
        {adding ? (
          <p className="hint" role="status">{hint || 'Ustaw kolor niżej, a potem dotknij „Dodaj”.'}</p>
        ) : edit ? (
          <>
            <p className="hint">
              {restoring
                ? 'Wrócą domyślne kolory, a własne znikną z palety. Kolory zadań się nie zmienią.'
                : 'Dotknij koloru, a potem zmień go niżej albo usuń. Kolory zadań się nie zmienią.'}
            </p>
            <div className="palette-actions">
              <button type="button" className="button danger" disabled={palette.length <= MIN_COLORS} onClick={remove}>
                Usuń kolor
              </button>
              <button type="button" className={restoring ? 'button danger is-asking' : 'button'} onClick={restore}>
                {restoring ? 'Tak, przywróć' : 'Przywróć domyślne'}
              </button>
            </div>
          </>
        ) : (
          <button type="button" className="link" onClick={startEdit}>Edytuj paletę</button>
        )}

        <ShadeSquare hsv={hsv} onChange={change} />
        <input
          type="range"
          className="hue"
          aria-label="Odcień"
          min={0}
          max={360}
          value={Math.round(hsv.h)}
          style={{ '--hue': `hsl(${hsv.h} 100% 50%)` } as CSSProperties}
          onChange={(e) => change({ ...hsv, h: Number(e.target.value) })}
        />
        {adding && (
          <div className="hex-reveal">
            <HexField hex={hex} onChange={(value) => change(hexToHsv(value))} />
          </div>
        )}
      </div>
    </dialog>,
    document.body,
  );
}

/** Saturation from left to right, brightness from bottom to top. */
function ShadeSquare({ hsv, onChange }: { hsv: Hsv; onChange: (hsv: Hsv) => void }) {
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    onChange({
      ...hsv,
      s: clamp((e.clientX - box.left) / box.width),
      v: 1 - clamp((e.clientY - box.top) / box.height),
    });
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const [ds, dv] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key] ?? [];
    if (ds === undefined || dv === undefined) return;
    e.preventDefault();
    onChange({ ...hsv, s: clamp(hsv.s + ds * 0.02), v: clamp(hsv.v + dv * 0.02) });
  };
  const [saturation, brightness] = [Math.round(hsv.s * 100), Math.round(hsv.v * 100)];
  return (
    <div
      className="shade"
      role="slider"
      tabIndex={0}
      aria-label="Nasycenie i jasność"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={saturation}
      aria-valuetext={`Nasycenie ${saturation}%, jasność ${brightness}%`}
      style={{ '--hue': `hsl(${hsv.h} 100% 50%)` } as CSSProperties}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && move(e)}
      onKeyDown={onKeyDown}
    >
      <span style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: hsvToHex(hsv) }} />
    </div>
  );
}

function HexField({ hex, onChange }: { hex: string; onChange: (hex: string) => void }) {
  /** Text while typing; null shows the current colour. */
  const [draft, setDraft] = useState<string | null>(null);
  const invalid = draft !== null && parseHex(draft) === null;
  return (
    <label className="hex-field">
      <span>HEX</span>
      <input
        type="text"
        value={draft ?? hex.toUpperCase()}
        maxLength={7}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        aria-invalid={invalid}
        onChange={(e) => {
          setDraft(e.target.value);
          // The short form waits for blur: "#7bf" may be the start of "#7bf0a1".
          const full = e.target.value.replace('#', '').length === 6 && parseHex(e.target.value);
          if (full) onChange(full);
        }}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        onBlur={() => {
          const value = draft === null ? null : parseHex(draft);
          if (value && value !== hex) onChange(value);
          setDraft(null);
        }}
      />
      {invalid && <small className="error">6 znaków: 0–9 i A–F</small>}
    </label>
  );
}
