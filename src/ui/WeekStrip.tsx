import {
  useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode,
} from 'react';
import { addDays, weekDays } from '../logic/dates';
import type { DateStr } from '../logic/types';
import { Icon } from './components';
import { monthTitle, weekTitle } from './format';

/** Weeks that can be reached in each direction: about 50 years. */
const REACH = 2600;
const COUNT = 2 * REACH + 1;
/** Weeks drawn on each side of the visible one; a swipe moves by one. */
const NEARBY = 3;
/** No scroll event for this long means that the strip has stopped. */
const SETTLE_MS = 90;
/** Longest wait for an animated move to reach its week. */
const ARRIVE_MS = 1500;
/** How long the month stays after the strip has stopped. */
const MONTH_MS = 500;
/** Mouse movement that turns a click into a drag. */
const DRAG_PX = 5;

const widthOf = (el: HTMLElement) => el.getBoundingClientRect().width;

/**
 * Seven days side by side, swiped to earlier and later weeks. Touch uses the browser's own
 * scrolling with snap points; mouse dragging, arrow keys and arrow buttons are added here. Belongs in the
 * header, where the month takes the place of the app's name while the strip moves.
 */
export function WeekStrip(props: {
  /** First day of the current week; the strip is centred on it. */
  thisWeek: DateStr;
  /** Called once the strip has stopped on another week. */
  onChange?: (weekStart: DateStr) => void;
  renderDay: (date: DateStr) => ReactNode;
}) {
  const { thisWeek } = props;
  const ref = useRef<HTMLDivElement>(null);
  /** The week the strip rests on. */
  const [settledWeek, setSettledWeek] = useState(REACH);
  const settled = useRef(REACH);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const drag = useRef<{ x: number; left: number; from: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  /** Where the strip is heading, so that quick key presses add up. */
  const heading = useRef<number | null>(null);
  const arriveBy = useRef(0);

  /** The week nearest to the middle, also while moving. */
  const [center, setCenter] = useState(REACH);
  /** The month is shown only while the strip moves, and shortly after. */
  const [moving, setMoving] = useState(false);
  const monthTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const startOf = (week: number) => addDays(thisWeek, (week - REACH) * 7);

  const scrollToWeek = (target: number) => {
    heading.current = target;
    arriveBy.current = Date.now() + ARRIVE_MS;
    const el = ref.current!;
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: target * widthOf(el), behavior: smooth ? 'smooth' : 'instant' });
  };

  useLayoutEffect(() => {
    ref.current!.scrollLeft = REACH * widthOf(ref.current!);
  }, []);

  useEffect(() => {
    const el = ref.current!;
    let width = widthOf(el);
    const observer = new ResizeObserver(() => {
      if (widthOf(el) === width) return;
      width = widthOf(el);
      el.scrollLeft = settled.current * width;
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      clearTimeout(timer.current);
      clearTimeout(monthTimer.current);
    };
  }, []);

  const nearest = () => Math.round(ref.current!.scrollLeft / widthOf(ref.current!));
  const settle = () => {
    if (drag.current?.moved) return;
    // On a busy phone the animation can start late; do not take that for the end of it.
    if (heading.current !== null && nearest() !== heading.current && Date.now() < arriveBy.current) {
      return settleSoon();
    }
    ref.current!.style.scrollSnapType = '';
    heading.current = null;
    const week = nearest();
    if (week === settled.current) return;
    settled.current = week;
    setSettledWeek(week);
    props.onChange?.(startOf(week));
  };
  const latestSettle = useRef(settle);
  latestSettle.current = settle;
  const settleSoon = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => latestSettle.current(), SETTLE_MS);
  };

  /** Setting the first position or resizing also scrolls, but stays on the same week. */
  const isResting = () =>
    Math.abs(ref.current!.scrollLeft / widthOf(ref.current!) - settled.current) < 0.01;
  const hideMonthSoon = () => {
    clearTimeout(monthTimer.current);
    // A finger can also hold the strip still between two weeks.
    monthTimer.current = setTimeout(() => (isResting() ? setMoving(false) : hideMonthSoon()), MONTH_MS);
  };

  const moveBy = (weeks: number) => {
    scrollToWeek((heading.current ?? nearest()) + weeks);
    settleSoon();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    // The focused day is about to leave the screen.
    ref.current!.focus({ preventScroll: true });
    moveBy(step);
  };

  const onPointerDown = (e: PointerEvent) => {
    heading.current = null;
    suppressClick.current = false;
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag.current = { x: e.clientX, left: ref.current!.scrollLeft, from: nearest(), moved: false };
  };
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    // The button was released outside before the drag had started.
    if (e.buttons === 0) return void (drag.current = null);
    const dx = e.clientX - d.x;
    if (!d.moved) {
      if (Math.abs(dx) < DRAG_PX) return;
      d.moved = true;
      ref.current!.setPointerCapture(e.pointerId);
      ref.current!.style.scrollSnapType = 'none';
    }
    ref.current!.scrollLeft = d.left - dx;
  };
  const onPointerEnd = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    suppressClick.current = true;
    const dx = e.clientX - d.x;
    scrollToWeek(Math.abs(dx) > widthOf(ref.current!) * 0.15 ? d.from - Math.sign(dx) : d.from);
    settleSoon();
  };

  const first = center - NEARBY;
  return (
    <>
      <p className={moving ? 'week-month is-shown' : 'week-month'} aria-hidden="true">
        {monthTitle(startOf(center).slice(0, 7))}
      </p>
      <div className="week-row">
        <button type="button" className="week-arrow" aria-label="Poprzedni tydzień" onClick={() => moveBy(-1)}>
          <Icon name="prev" />
        </button>
        <div
          ref={ref}
          className="week-strip"
          role="group"
          aria-label="Dni tygodnia. Strzałki w lewo i w prawo zmieniają tydzień."
          tabIndex={0}
          onScroll={() => {
            setCenter(nearest());
            if (!isResting()) setMoving(true);
            hideMonthSoon();
            settleSoon();
          }}
          onKeyDown={onKeyDown}
          onWheel={() => (heading.current = null)}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onClickCapture={(e) => {
            if (suppressClick.current) e.stopPropagation();
            suppressClick.current = false;
          }}
        >
          <div className="week-track" style={{ width: `${COUNT * 100}%` }}>
            <div style={{ flex: 'none', width: `${(first / COUNT) * 100}%` }} />
            {Array.from({ length: 2 * NEARBY + 1 }, (_, i) => first + i).map((week) => (
              <div key={week} className="week-page" style={{ width: `${100 / COUNT}%` }} inert={week !== center}>
                {weekDays(startOf(week)).map(props.renderDay)}
              </div>
            ))}
          </div>
        </div>
        <button type="button" className="week-arrow" aria-label="Następny tydzień" onClick={() => moveBy(1)}>
          <Icon name="next" />
        </button>
      </div>
      <p className="visually-hidden" aria-live="polite">{weekTitle(startOf(settledWeek))}</p>
    </>
  );
}
