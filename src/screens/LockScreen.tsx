import { Fingerprint } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { askToUnlock } from '../lock';
import { splashColors } from '../ui/splash';

/** Over everything, also open dialogs, which stay as they were. Looks like the loading screen. */
export function LockScreen({ onUnlock, onLeave }: { onUnlock: () => void; onLeave: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const show = () => {
    if (!ref.current || ref.current.open) return;
    ref.current.showModal();
    ref.current.focus();
  };
  useLayoutEffect(show, []);

  const unlock = async () => {
    setBusy(true);
    setFailed(false);
    const result = await askToUnlock();
    setBusy(false);
    if (result === 'ok') onUnlock();
    else setFailed(result === 'failed');
  };

  const { fill, onFill } = splashColors();
  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      className="lock-screen"
      aria-label="Aplikacja zablokowana"
      style={{ '--fill': fill, '--on-fill': onFill } as CSSProperties}
      // Going back must not open the app; older browsers close it anyway, so it is shown again.
      {...{ closedby: 'none' }}
      onCancel={(e) => e.preventDefault()}
      onClose={show}
    >
      <b className="app-name">Next6months</b>
      <div className="lock-actions">
        {failed && <p role="alert">Nie udało się. Spróbuj ponownie.</p>}
        <button type="button" className="lock-button" disabled={busy} onClick={() => void unlock()}>
          <Fingerprint aria-hidden="true" />
          Odblokuj
        </button>
        <button type="button" className="lock-leave" onClick={() => (leaving ? onLeave() : setLeaving(true))}>
          {leaving ? 'Tak, wyloguj' : 'Wyloguj'}
        </button>
      </div>
    </dialog>
  );
}
