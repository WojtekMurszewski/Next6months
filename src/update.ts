/** Longer than switching takes; then the app starts in the old version, and tries again next time. */
const MAX_WAIT_MS = 3000;

/**
 * A new version is downloaded in the background while the app is used, see vite.config.ts. Here, at
 * the next start and before anything is shown, it takes over. Resolves when the app can start.
 */
export async function switchToNewVersion(): Promise<void> {
  const worker = navigator.serviceWorker;
  // Missing on addresses without https, e.g. on a phone in the home network.
  const waiting = (await worker?.getRegistration().catch(() => undefined))?.waiting;
  if (!waiting) return;
  await new Promise<void>((resolve) => {
    const giveUp = setTimeout(resolve, MAX_WAIT_MS);
    worker.addEventListener('controllerchange', () => {
      // After this time the app is already in use.
      clearTimeout(giveUp);
      location.reload();
    }, { once: true, signal: AbortSignal.timeout(MAX_WAIT_MS) });
    waiting.postMessage({ type: 'SKIP_WAITING' });
  });
}
