import { useEffect, useRef, useState } from 'react';
import { setNote } from '../logic/habits';
import type { DateStr } from '../logic/types';
import { useStore } from './hooks';

const SAVE_DELAY_MS = 800;

/**
 * Saves after a pause in typing, and at once when leaving the day, the screen or the app.
 * Use with key={date}.
 */
export function NoteField(props: {
  date: DateStr;
  today: DateStr;
  /** Read-only until the user confirms changing an older day. */
  locked: boolean;
  onLockedClick: () => void;
}) {
  const { date, today, locked } = props;
  const { store, data } = useStore();
  const [draft, setDraft] = useState<string | null>(null);
  const pending = useRef<{ note: string; timer: ReturnType<typeof setTimeout> } | null>(null);

  const flush = () => {
    if (!pending.current) return;
    const { note, timer } = pending.current;
    clearTimeout(timer);
    pending.current = null;
    store.saveDay(date, setNote(store.getData().days[date], note, date, today));
    setDraft(null);
  };
  const latestFlush = useRef(flush);
  latestFlush.current = flush;

  useEffect(() => {
    const save = () => latestFlush.current();
    const onHide = () => document.visibilityState === 'hidden' && save();
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', save);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', save);
      save();
    };
  }, []);

  return (
    <textarea
      id="note"
      rows={4}
      value={draft ?? data.days[date]?.note ?? ''}
      readOnly={locked}
      onClick={locked ? props.onLockedClick : undefined}
      placeholder={locked ? 'Brak notatki' : 'Co warto zapamiętać z tego dnia?'}
      onBlur={flush}
      onChange={(e) => {
        const note = e.target.value;
        setDraft(note);
        if (pending.current) clearTimeout(pending.current.timer);
        pending.current = { note, timer: setTimeout(() => latestFlush.current(), SAVE_DELAY_MS) };
      }}
    />
  );
}
