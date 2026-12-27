import type { ReactNode } from 'react';
import { addDays, weekDays } from '../logic/dates';
import type { DateStr } from '../logic/types';
import { Icon } from './components';
import { monthTitle, weekTitle } from './format';
import { useStrip } from './useStrip';

/** Weeks that can be reached in each direction: about 50 years. */
const REACH = 2600;
const COUNT = 2 * REACH + 1;
/** Weeks drawn on each side of the visible one; a swipe moves by one. */
const NEARBY = 3;

/**
 * Seven days side by side, swiped to earlier and later weeks. Belongs in the header, where the
 * month takes the place of the app's name while the strip moves.
 */
export function WeekStrip(props: {
  /** First day of the current week; the strip is centred on it. */
  thisWeek: DateStr;
  /** Called once the strip has stopped on another week. */
  onChange?: (weekStart: DateStr) => void;
  renderDay: (date: DateStr) => ReactNode;
}) {
  const startOf = (week: number) => addDays(props.thisWeek, (week - REACH) * 7);
  const { center, settledIndex, moving, moveBy, stripProps } = useStrip({
    count: COUNT,
    start: REACH,
    visible: 1,
    onSettle: (week) => props.onChange?.(startOf(week)),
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
          className="strip week-strip"
          role="group"
          aria-label="Dni tygodnia. Strzałki w lewo i w prawo zmieniają tydzień."
        >
          <div className="strip-track" style={{ width: `${COUNT * 100}%` }}>
            <div style={{ flex: 'none', width: `${(first / COUNT) * 100}%` }} />
            {Array.from({ length: 2 * NEARBY + 1 }, (_, i) => first + i).map((week) => (
              <div key={week} className="week-page" style={{ width: `${100 / COUNT}%` }} inert={week !== center}>
                {weekDays(startOf(week)).map(props.renderDay)}
              </div>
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
