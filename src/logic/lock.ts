/** The app can be left for this long, e.g. to copy something, without unlocking it again. */
export const LOCK_AFTER_MS = 60_000;

/** Both times in ms. A clock moved back counts as a long time. */
export function isAwayTooLong(leftAt: number, now: number): boolean {
  return now < leftAt || now - leftAt >= LOCK_AFTER_MS;
}

/** Whether the phone really checked the finger or PIN: the "user verified" flag of a WebAuthn answer. */
export function isUserVerified(authenticatorData: ArrayBuffer): boolean {
  const flags = new Uint8Array(authenticatorData)[32] ?? 0;
  return (flags & 0b100) !== 0;
}
