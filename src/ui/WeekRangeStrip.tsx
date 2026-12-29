import { addDays } from '../logic/dates';
import type { DateStr } from '../logic/types';
import { Icon } from './components';
import { monthTitle, weekRange, weekTitle } from './format';
import { useStrip } from './useStrip';

/** Weeks that can be reached in each direction: about 50 years. */
const REACH = 2600;
const COUNT = 2 * REACH + 1;
/** Weeks drawn on each side of the chosen one. */
const NEARBY = 4;
/** One empty place at each end, so that every week can be in the middle. */
const SLOTS = COUNT + 2;

/** Whole weeks: the chosen one in the middle, its neighbours dimmed. Belongs in the header. */
export function WeekRangeStrip(props: {
  /** First day of the current week. */
  thisWeek: DateStr;
  /** Called once the strip has stopped on another week. */
  onChange: (weekStart: DateStr) => void;
}) {
  const startOf = (week: number) => addDays(props.thisWeek, (week - REACH) * 7);
  const { center, settledIndex, moving, moveTo, moveBy, stripProps } = useStrip({
    count: COUNT,
    start: REACH,
    visible: 3,
    onSettle: (week) => props.onChange(startOf(week)),
  });
  const first = center - NEARBY;
  return (
    <>
      <p className={moving ? 'week-month is-shown' : 'week-month'} aria-hidden="true">
        {monthTitle(startOf(center).slice(0, 7))}
      </p>
      <div className="strip-row">
        <button type="button" className="strip-arrow" aria-label="Poprzedni tydzień" onClick={() => moveBy(-1)}>
          <Icon name="prev" />
        </button>
        <div
          {...stripProps}
          className="strip range-strip"
          role="group"
          aria-label="Tydzień. Strzałki w lewo i w prawo zmieniają tydzień."
        >
          <div className="strip-track" style={{ width: `${(SLOTS / 3) * 100}%` }}>
            <div style={{ flex: 'none', width: `${((first + 1) / SLOTS) * 100}%` }} />
            {Array.from({ length: 2 * NEARBY + 1 }, (_, i) => first + i).map((week) => (
              <button
                key={week}
                type="button"
                className="strip-item is-week"
                style={{ width: `${100 / SLOTS}%` }}
                // The strip itself is focused and moved with the arrow keys.
                tabIndex={-1}
                aria-label={weekTitle(startOf(week))}
                aria-pressed={week === center}
                aria-current={week === REACH ? 'date' : undefined}
                onClick={() => moveTo(week)}
              >
                <span>{weekRange(startOf(week))}</span>
              </button>
            ))}
          </div>
        </div>
        <button type="button" className="strip-arrow" aria-label="Następny tydzień" onClick={() => moveBy(1)}>
          <Icon name="next" />
        </button>
      </div>
      <p className="visually-hidden" aria-live="polite">{weekTitle(startOf(settledIndex))}</p>
    </>
  );
}
