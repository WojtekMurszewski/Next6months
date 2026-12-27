import { useState } from 'react';
import { firebase } from '../firebase';
import { signIn, signOut, type Session } from '../session';

export function StartScreen(props: {
  status: Exclude<Session['status'], 'loading' | 'owner'>;
  onGuest: () => void;
  onRetry: () => void;
}) {
  const { status } = props;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const logIn = async () => {
    setBusy(true);
    setError(null);
    setError(await signIn());
    setBusy(false);
  };

  return (
    <main className="start">
      <img src="/favicon.svg" alt="" width="64" height="64" />
      <h1 className="app-name">Next6months</h1>
      <p>Cele na rok, cele na tydzień, codzienne nawyki i notatki w jednym miejscu.</p>

      {status === 'denied' && (
        <p className="notice" role="alert">
          To konto Google nie ma dostępu do zapisu. Możesz obejrzeć aplikację jako gość.
        </p>
      )}
      {status === 'error' && (
        <p className="notice" role="alert">
          Nie udało się sprawdzić dostępu. Sprawdź połączenie z internetem i spróbuj ponownie.
        </p>
      )}
      {error && <p className="notice" role="alert">{error}</p>}

      <div className="start-actions">
        {status === 'error' && (
          <button type="button" className="button primary" onClick={props.onRetry}>
            Spróbuj ponownie
          </button>
        )}
        {status === 'signedOut' && firebase && (
          <button type="button" className="button primary" onClick={logIn} disabled={busy}>
            Zaloguj przez Google
          </button>
        )}
        <button
          type="button"
          className={status === 'denied' ? 'button primary' : 'button'}
          onClick={props.onGuest}
        >
          Wejdź jako gość
        </button>
        {status !== 'signedOut' && (
          <button type="button" className="button quiet" onClick={() => void signOut()}>
            Użyj innego konta
          </button>
        )}
      </div>
      <p className="hint">Gość widzi przykładowe dane. Nic się nie zapisuje.</p>
    </main>
  );
}
