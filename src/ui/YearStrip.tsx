import { Icon } from './components';
import { useStrip } from './useStrip';

/** The chosen year in the middle, with its neighbours dimmed at the sides. Belongs in the header. */
export function YearStrip(props: {
  current: number;
  min: number;
  max: number;
  /** Called once the strip has stopped on another year. */
  onChange: (year: number) => void;
}) {
  const { current, min, max } = props;
  const count = max - min + 1;
  const { center, settledIndex, moveTo, moveBy, stripProps } = useStrip({
    count,
    start: current - min,
    visible: 3,
    onSettle: (index) => props.onChange(min + index),
  });
  // One more year at each end fills the sides, but cannot be chosen.
  const years = Array.from({ length: count + 2 }, (_, i) => min - 1 + i);
  return (
    <>
      <div className="strip-row">
        <button
          type="button"
          className="strip-arrow"
          aria-label="Poprzedni rok"
          disabled={center === 0}
          onClick={() => moveBy(-1)}
        >
          <Icon name="prev" />
        </button>
        <div
          {...stripProps}
          className="strip year-strip"
          role="group"
          aria-label="Rok. Strzałki w lewo i w prawo zmieniają rok."
        >
          <div className="strip-track">
            {years.map((year) => (
              <button
                key={year}
                type="button"
                className="year"
                // The strip itself is focused and moved with the arrow keys.
                tabIndex={-1}
                aria-pressed={year === min + center}
                aria-current={year === current ? 'date' : undefined}
                disabled={year < min || year > max}
                onClick={() => moveTo(year - min)}
              >
                <span>{year}</span>
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="strip-arrow"
          aria-label="Następny rok"
          disabled={center === count - 1}
          onClick={() => moveBy(1)}
        >
          <Icon name="next" />
        </button>
      </div>
      <p className="visually-hidden" aria-live="polite">{min + settledIndex}</p>
    </>
  );
}
