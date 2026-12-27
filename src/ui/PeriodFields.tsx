import { addDays, weekStartOf } from '../logic/dates';
import { MIN_START, earliestEnd, endOf, latestStart, type Period } from '../logic/period';
import type { DateStr, Habit, WeeklyGoal } from '../logic/types';
import { DateField } from './DateField';
import { longDate } from './format';

/** The period shown in the editor; weekly goals always cover whole weeks. */
export function periodOf(item: Habit | WeeklyGoal | null, today: DateStr, weekly = false): Period {
  const start = item?.activeFrom ?? today;
  return { start: weekly ? weekStartOf(start) : start, end: item && endOf(item) };
}

/** "Od kiedy" and "Do kiedy" of a habit or weekly goal, with what the change means for history. */
export function PeriodFields(props: {
  value: Period;
  /** The period before editing. */
  saved: Period;
  /** Days with ticks, which have to stay inside the period. */
  tickDates: DateStr[];
  today: DateStr;
  weekly?: boolean;
  onChange: (period: Period) => void;
}) {
  const { value, saved, tickDates, today, weekly } = props;
  const { start, end } = value;
  const latest = latestStart(tickDates, today);
  const earliest = earliestEnd(tickDates, start);
  const note = (limit: string | false) =>
    [weekly && 'Cel obejmuje całe tygodnie, od poniedziałku do niedzieli.', limit].filter(Boolean).join(' ') || undefined;
  return (
    <>
      <div className="date-pair">
        <DateField
          label="Od kiedy"
          value={start}
          min={MIN_START}
          max={end && end < latest ? end : latest}
          note={note(latest < today && `Nie później niż ${longDate(latest)}, bo wtedy jest pierwsze odznaczenie.`)}
          onChange={(date) => date && props.onChange({ start: weekly ? weekStartOf(date) : date, end })}
        />
        <DateField
          label="Do kiedy"
          value={end}
          min={earliest}
          note={note(earliest > start && `Nie wcześniej niż ${longDate(earliest)}, bo wtedy jest ostatnie odznaczenie.`)}
          emptyLabel="Bez końca"
          onChange={(date) => props.onChange({ start, end: date && weekly ? addDays(weekStartOf(date), 6) : date })}
        />
      </div>
      {start < saved.start && (
        <p className="hint">
          {weekly
            ? 'Wcześniejsze tygodnie bez odznaczeń będą miały 0%.'
            : 'Wcześniejsze dni bez odznaczenia będą liczone jako niezrobione.'}
        </p>
      )}
      {end && end !== saved.end && (
        <p className="hint">Po tym {weekly ? 'tygodniu cel' : 'dniu nawyk'} zniknie z listy. Historia zostaje.</p>
      )}
      {saved.end && saved.end < today && (!end || end > saved.end) && (
        <p className="hint">
          {weekly
            ? `Tygodnie po ${longDate(saved.end)} bez odznaczeń będą miały 0%.`
            : `Dni po ${longDate(saved.end)} bez odznaczenia będą liczone jako niezrobione.`}
        </p>
      )}
    </>
  );
}
