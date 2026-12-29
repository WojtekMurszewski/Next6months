import type { ReactNode } from 'react';
import { Icon } from './components';
import { useStrip } from './useStrip';

/** The chosen year or month in the middle, with its neighbours dimmed at the sides. Belongs in the header. */
export function ItemStrip(props: {
  count: number;
  /** Item shown first. */
  start: number;
  /** The one with today. */
  current: number;
  /** "Rok" or "Miesiąc". */
  kind: string;
  /** Also called with -1 and count, for the dimmed places at both ends. */
  render: (index: number) => ReactNode;
  /** Full name for screen readers. */
  name: (index: number) => string;
  /** Called once the strip has stopped on another item. */
  onChange: (index: number) => void;
}) {
  const { count, current, kind } = props;
  const { center, settledIndex, moveTo, moveBy, stripProps } = useStrip({
    count,
    start: props.start,
    visible: 3,
    onSettle: props.onChange,
  });
  return (
    <>
      <div className="strip-row">
        <button
          type="button"
          className="strip-arrow"
          aria-label={`Poprzedni ${kind.toLowerCase()}`}
          disabled={center === 0}
          onClick={() => moveBy(-1)}
        >
          <Icon name="prev" />
        </button>
        <div
          {...stripProps}
          className="strip item-strip"
          role="group"
          aria-label={`${kind}. Strzałki w lewo i w prawo zmieniają ${kind.toLowerCase()}.`}
        >
          <div className="strip-track">
            {/* One more at each end fills the sides, but cannot be chosen. */}
            {Array.from({ length: count + 2 }, (_, i) => i - 1).map((index) => (
              <button
                key={index}
                type="button"
                className="strip-item"
                // The strip itself is focused and moved with the arrow keys.
                tabIndex={-1}
                aria-label={props.name(index)}
                aria-pressed={index === center}
                aria-current={index === current ? 'date' : undefined}
                disabled={index < 0 || index >= count}
                onClick={() => moveTo(index)}
              >
                <span>{props.render(index)}</span>
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="strip-arrow"
          aria-label={`Następny ${kind.toLowerCase()}`}
          disabled={center === count - 1}
          onClick={() => moveBy(1)}
        >
          <Icon name="next" />
        </button>
      </div>
      <p className="visually-hidden" aria-live="polite">{props.name(settledIndex)}</p>
    </>
  );
}
