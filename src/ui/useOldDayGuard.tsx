import { useState } from 'react';
import { needsConfirmation } from '../logic/dates';
import type { DateStr } from '../logic/types';
import { FormDialog } from './components';
import { longDate } from './format';

/**
 * Asks before an older day is changed, once per visit to that day.
 * Call reset() when the user moves to another day.
 */
export function useOldDayGuard(today: DateStr) {
  const [unlocked, setUnlocked] = useState<DateStr | null>(null);
  const [pending, setPending] = useState<{ date: DateStr; action: () => void } | null>(null);

  const isLocked = (date: DateStr) => needsConfirmation(date, today) && date !== unlocked;
  return {
    isLocked,
    reset: () => setUnlocked(null),
    /** Runs the action now, or after confirmation; it must read fresh data when it runs. */
    guard(date: DateStr, action: () => void) {
      if (isLocked(date)) setPending({ date, action });
      else action();
    },
    dialog: pending && (
      <FormDialog
        title={`Zmienić dane z ${longDate(pending.date)}?`}
        submitLabel="Tak, zmień"
        onSubmit={() => {
          setUnlocked(pending.date);
          pending.action();
        }}
        onClose={() => setPending(null)}
      >
        <p>To starszy dzień. Po potwierdzeniu możesz go zmieniać, dopóki z niego nie wyjdziesz.</p>
      </FormDialog>
    ),
  };
}
