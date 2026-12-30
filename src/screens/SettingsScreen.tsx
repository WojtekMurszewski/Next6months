import { Fingerprint } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { askToUnlock, canLock, isLockOn, turnLockOff, turnLockOn } from '../lock';
import { ACCENTS, accentHex, tint, type AccentKey } from '../ui/appearance';
import { closeDialog } from '../ui/closeDialog';
import { ColorPanel } from '../ui/ColorPanel';
import { ConfirmButton, Icon, IconButton } from '../ui/components';
import { useStore, type ThemeChoice, type ThemeControl } from '../ui/hooks';

const MODES: { value: ThemeChoice; label: string }[] = [
  { value: 'light', label: 'Jasny' },
  { value: 'dark', label: 'Ciemny' },
  { value: 'system', label: 'Jak w telefonie' },
];

export interface Account {
  /** Missing in guest mode. */
  email?: string | null;
  onLeave: () => void;
}

/** Full-screen settings; every change applies at once, so there is nothing to save. */
export function SettingsScreen(props: { theme: ThemeControl; account: Account; onClose: () => void }) {
  const { theme, account } = props;
  const { store, data } = useStore();
  const ref = useRef<HTMLDialogElement>(null);
  const [choosing, setChoosing] = useState(false);
  const custom = !Object.hasOwn(ACCENTS, data.accent);

  useEffect(() => {
    if (ref.current?.open) return;
    ref.current?.showModal();
    ref.current?.focus();
  }, []);

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      className="editor"
      aria-label="Ustawienia"
      onClose={(e) => {
        if (e.target === ref.current) props.onClose();
      }}
      onCancel={(e) => {
        if (e.target !== ref.current) return;
        e.preventDefault();
        void closeDialog(ref.current);
      }}
    >
      <div className="settings">
        <div className="editor-head">
          <IconButton icon="close" label="Zamknij ustawienia" onClick={() => void closeDialog(ref.current)} />
          <h2>Ustawienia</h2>
        </div>

        <section>
          <h3>Kolor aplikacji</h3>
          <div className="accent-picker" role="group" aria-label="Kolor aplikacji">
            {(Object.keys(ACCENTS) as AccentKey[]).map((key) => (
              <button
                key={key}
                type="button"
                className="tinted"
                style={tint(ACCENTS[key].hex)}
                aria-label={ACCENTS[key].label}
                title={ACCENTS[key].label}
                aria-pressed={key === data.accent}
                onClick={() => store.saveAccent(key)}
              >
                <span>{key === data.accent && <Icon name="check" />}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="button own-color tinted"
            style={tint(accentHex(data.accent))}
            aria-haspopup="dialog"
            aria-pressed={custom}
            onClick={() => setChoosing(true)}
          >
            {custom ? <span className="swatch" /> : <Icon name="plus" />}
            Własny kolor
          </button>
        </section>

        <section>
          <h3>Tryb</h3>
          <div className="segments" role="group" aria-label="Tryb">
            {MODES.map((mode) => (
              <button
                key={mode.value}
                type="button"
                aria-pressed={theme.choice === mode.value}
                onClick={() => theme.choose(mode.value)}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </section>

        {!store.isGuest && <LockSwitch />}

        <section>
          <h3>Konto</h3>
          {store.isGuest ? (
            <>
              <p className="account">Tryb gościa. Zmiany nie są zapisywane.</p>
              <button type="button" className="button" onClick={account.onLeave}>
                Wyjdź z trybu gościa
              </button>
            </>
          ) : (
            <>
              {account.email && <p className="account">{account.email}</p>}
              <ConfirmButton
                label="Wyloguj"
                confirmLabel="Tak, wyloguj"
                hint="Dane zostają na Twoim koncie. Zmiany zrobione bez internetu wyślą się po ponownym zalogowaniu na tym urządzeniu."
                onConfirm={account.onLeave}
              />
            </>
          )}
        </section>
      </div>

      {choosing && (
        <ColorPanel
          value={{ icon: 'check', color: accentHex(data.accent) }}
          onPick={(color) => store.saveAccent(color)}
          onClose={() => setChoosing(false)}
        />
      )}
    </dialog>
  );
}

/** The app's lock on this device. Turning it off needs the finger too. */
function LockSwitch() {
  const [on, setOn] = useState(isLockOn);
  const [possible, setPossible] = useState(true);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => void canLock().then(setPossible), []);

  const change = async () => {
    setBusy(true);
    setFailed(false);
    const result = await (on ? askToUnlock() : turnLockOn());
    if (result === 'ok' && on) turnLockOff();
    setBusy(false);
    setOn(isLockOn());
    setFailed(result === 'failed');
  };

  return (
    <section>
      <button
        type="button"
        role="switch"
        className="switch-row"
        aria-checked={on}
        disabled={busy || (!possible && !on)}
        onClick={() => void change()}
      >
        <Fingerprint aria-hidden="true" />
        Blokada odciskiem palca
        <span className="switch" />
      </button>
      {!possible && !on && <p className="hint">Najpierw ustaw w telefonie odcisk palca albo PIN.</p>}
      {failed && <p className="error" role="alert">Nie udało się. Spróbuj ponownie.</p>}
    </section>
  );
}
