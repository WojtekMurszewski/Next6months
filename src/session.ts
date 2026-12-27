import {
  GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut,
} from 'firebase/auth';
import { doc, getDoc, getDocFromCache, type Firestore } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { firebase } from './firebase';

export type Session =
  | { status: 'loading' }
  | { status: 'signedOut' }
  /** Signed in, but not on the owners' list. */
  | { status: 'denied' }
  /** The owners' list could not be checked, usually because of no connection. */
  | { status: 'error' }
  | { status: 'owner'; uid: string; email: string | null };

/** The cache lets the app start offline; the security rules still guard every access. */
async function isAllowed(db: Firestore, uid: string): Promise<boolean> {
  const ref = doc(db, 'allowed', uid);
  const cached = await getDocFromCache(ref).catch(() => null);
  return cached?.exists() || (await getDoc(ref)).exists();
}

export function useSession() {
  const [session, setSession] = useState<Session>({ status: firebase ? 'loading' : 'signedOut' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!firebase) return;
    const { auth, db } = firebase;
    let latest = 0;
    const stop = onAuthStateChanged(auth, async (user) => {
      const call = ++latest;
      if (!user) return setSession({ status: 'signedOut' });
      setSession({ status: 'loading' });
      const next = await isAllowed(db, user.uid).then(
        (ok): Session => (ok ? { status: 'owner', uid: user.uid, email: user.email } : { status: 'denied' }),
        (): Session => ({ status: 'error' }),
      );
      if (call === latest) setSession(next);
    });
    return () => {
      latest = -1;
      stop();
    };
  }, [attempt]);

  return { session, retry: () => setAttempt((n) => n + 1) };
}

/** Returns a message for the user, or null on success or when they closed the window. */
export async function signIn(): Promise<string | null> {
  if (!firebase) return 'Logowanie nie jest skonfigurowane.';
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await signInWithPopup(firebase.auth, provider);
    return null;
  } catch (error) {
    switch ((error as { code?: string }).code) {
      case 'auth/popup-closed-by-user':
      case 'auth/cancelled-popup-request':
        return null;
      case 'auth/popup-blocked':
        return 'Przeglądarka zablokowała okno logowania. Zezwól na wyskakujące okna i spróbuj ponownie.';
      case 'auth/network-request-failed':
        return 'Brak połączenia z internetem. Spróbuj ponownie, gdy wróci.';
      case 'auth/unauthorized-domain':
        return 'Pod tym adresem logowanie nie działa. Możesz wejść jako gość.';
      default:
        console.error(error);
        return 'Nie udało się zalogować. Spróbuj ponownie.';
    }
  }
}

export async function signOut(): Promise<void> {
  if (firebase) await firebaseSignOut(firebase.auth);
}
