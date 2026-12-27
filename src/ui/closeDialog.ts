/** Longer than any closing animation in styles.css; a paused animation must not block closing. */
const MAX_WAIT_MS = 400;

export const isClosing = (dialog: HTMLDialogElement | null) => dialog?.dataset.closing === 'true';

/** Plays the closing animation from styles.css, then closes; the "close" event follows. */
export async function closeDialog(dialog: HTMLDialogElement | null | undefined): Promise<void> {
  if (!dialog?.open || isClosing(dialog)) return;
  dialog.dataset.closing = 'true';
  await Promise.race([
    Promise.allSettled(dialog.getAnimations().map((a) => a.finished)),
    new Promise((resolve) => setTimeout(resolve, MAX_WAIT_MS)),
  ]);
  dialog.close();
}
