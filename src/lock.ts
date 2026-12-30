import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { isAwayTooLong, isUserVerified } from './logic/lock';

/**
 * The app's lock: the phone checks the finger, or its own PIN, through WebAuthn. It keeps away
 * someone holding the unlocked phone; the data itself is guarded by signing in and the rules.
 * Set on each device separately, so only the key's id is saved, and only here.
 */
const KEY = 'lock';

export type LockResult = 'ok' | 'cancelled' | 'failed';

function savedId(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export const isLockOn = () => savedId() !== null;

/** Whether this device can check a finger, a face or a PIN. */
export async function canLock(): Promise<boolean> {
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

const random = (length: number) => crypto.getRandomValues(new Uint8Array(length));

const resultOf = (error: unknown): LockResult => {
  // Also after a timeout or too many wrong fingers; the phone explains that itself.
  if ((error as { name?: string }).name === 'NotAllowedError') return 'cancelled';
  console.error(error);
  return 'failed';
};

export async function turnLockOn(): Promise<LockResult> {
  try {
    const key = (await navigator.credentials.create({
      publicKey: {
        challenge: random(32),
        rp: { name: 'Next6months' },
        // Shown by some phones, so nothing personal.
        user: { id: random(16), name: 'Next6months', displayName: 'Next6months' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: {
          authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged',
        },
      },
    })) as PublicKeyCredential | null;
    if (!key) return 'cancelled';
    localStorage.setItem(KEY, btoa(String.fromCharCode(...new Uint8Array(key.rawId))));
    return 'ok';
  } catch (error) {
    return resultOf(error);
  }
}

/** Asks for the finger or PIN. Works without the internet, as nothing is checked elsewhere. */
export async function askToUnlock(): Promise<LockResult> {
  try {
    const id = Uint8Array.from(atob(savedId() ?? ''), (c) => c.charCodeAt(0));
    const key = (await navigator.credentials.get({
      publicKey: {
        challenge: random(32),
        allowCredentials: [{ type: 'public-key', id, transports: ['internal'] }],
        userVerification: 'required',
      },
    })) as PublicKeyCredential | null;
    if (!key) return 'cancelled';
    const { authenticatorData } = key.response as AuthenticatorAssertionResponse;
    return isUserVerified(authenticatorData) ? 'ok' : 'failed';
  } catch (error) {
    return resultOf(error);
  }
}

export function turnLockOff() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Storage is blocked, so there was no lock either.
  }
}

/** Locked at the start and after a longer break. */
export function useLock() {
  const [isLocked, setIsLocked] = useState(isLockOn);
  /** False until the first unlocking; nothing of the app is drawn before that. */
  const [wasOpen, setWasOpen] = useState(!isLocked);

  useEffect(() => {
    let leftAt: number | null = null;
    const onChange = () => {
      const { dataset } = document.documentElement;
      if (document.visibilityState === 'hidden') {
        if (!isLockOn()) return;
        leftAt = Date.now();
        // Hides everything already now, so that nothing flashes after coming back.
        dataset.covered = '';
        return;
      }
      if (leftAt !== null && isLockOn() && isAwayTooLong(leftAt, Date.now())) flushSync(() => setIsLocked(true));
      leftAt = null;
      delete dataset.covered;
    };
    document.addEventListener('visibilitychange', onChange);
    return () => {
      document.removeEventListener('visibilitychange', onChange);
      delete document.documentElement.dataset.covered;
    };
  }, []);

  const open = () => {
    setIsLocked(false);
    setWasOpen(true);
  };
  return { isLocked, wasOpen, open };
}
