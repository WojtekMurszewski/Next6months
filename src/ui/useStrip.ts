import {
  useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent,
} from 'react';

/** No scroll event for this long means that the strip has stopped. */
const SETTLE_MS = 90;
/** Longest wait for an animated move to reach its place. */
const ARRIVE_MS = 1500;
/** How long "moving" stays on after the strip has stopped. */
const MOVING_MS = 500;
/** Mouse movement that turns a click into a drag. */
const DRAG_PX = 5;
/** Part of an item that has to be dragged to move to the next one. */
const DRAG_SHARE = 0.15;

/**
 * A row of equal items moved sideways, always resting on one of them. Touch uses the browser's own
 * scrolling with snap points; mouse dragging, arrow keys and moves from buttons are added here.
 */
export function useStrip(options: {
  count: number;
  /** Item shown first. */
  start: number;
  /** Items that fit in the strip at once. */
  visible: number;
  /** Called once the strip has stopped on another item. */
  onSettle?: (index: number) => void;
}) {
  const { count, start, visible } = options;
  const ref = useRef<HTMLDivElement>(null);
  /** The item the strip rests on. */
  const [settledIndex, setSettledIndex] = useState(start);
  const settled = useRef(start);
  /** The nearest item, also while moving. */
  const [center, setCenter] = useState(start);
  const [moving, setMoving] = useState(false);
  const settleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const movingTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const drag = useRef<{ x: number; left: number; from: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  /** Where the strip is heading, so that quick key presses add up. */
  const heading = useRef<number | null>(null);
  const arriveBy = useRef(0);

  const step = () => ref.current!.getBoundingClientRect().width / visible;
  const clamp = (index: number) => Math.min(count - 1, Math.max(0, index));
  const nearest = () => clamp(Math.round(ref.current!.scrollLeft / step()));
  /** Setting the first position or resizing also scrolls, but stays on the same item. */
  const isResting = () => Math.abs(ref.current!.scrollLeft / step() - settled.current) < 0.01;

  const latestStep = useRef(step);
  latestStep.current = step;
  useLayoutEffect(() => {
    ref.current!.scrollLeft = settled.current * latestStep.current();
  }, []);

  useEffect(() => {
    const el = ref.current!;
    let last = latestStep.current();
    const observer = new ResizeObserver(() => {
      if (!ref.current) return;
      const now = latestStep.current();
      if (now === last) return;
      last = now;
      el.scrollLeft = settled.current * now;
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      clearTimeout(settleTimer.current);
      clearTimeout(movingTimer.current);
    };
  }, []);

  const settle = () => {
    if (!ref.current || drag.current?.moved) return;
    // On a busy phone the animation can start late; do not take that for the end of it.
    if (heading.current !== null && nearest() !== heading.current && Date.now() < arriveBy.current) {
      return settleSoon();
    }
    ref.current!.style.scrollSnapType = '';
    heading.current = null;
    const index = nearest();
    if (index === settled.current) return;
    settled.current = index;
    setSettledIndex(index);
    options.onSettle?.(index);
  };
  const latestSettle = useRef(settle);
  latestSettle.current = settle;
  const settleSoon = () => {
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => latestSettle.current(), SETTLE_MS);
  };
  const stopMovingSoon = () => {
    clearTimeout(movingTimer.current);
    // A finger can also hold the strip still between two items.
    movingTimer.current = setTimeout(() => {
      if (!ref.current) return;
      if (isResting()) setMoving(false);
      else stopMovingSoon();
    }, MOVING_MS);
  };

  const moveTo = (index: number) => {
    const target = clamp(index);
    heading.current = target;
    arriveBy.current = Date.now() + ARRIVE_MS;
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    ref.current!.scrollTo({ left: target * step(), behavior: smooth ? 'smooth' : 'instant' });
    settleSoon();
  };
  const moveBy = (items: number) => moveTo((heading.current ?? nearest()) + items);

  const onPointerEnd = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    suppressClick.current = true;
    const items = (d.x - e.clientX) / step();
    moveTo(Math.abs(items) > DRAG_SHARE ? d.from + Math.sign(items) * Math.max(1, Math.round(Math.abs(items))) : d.from);
  };

  return {
    center,
    settledIndex,
    moving,
    moveTo,
    moveBy,
    /** For the scrolling element. */
    stripProps: {
      ref,
      tabIndex: 0,
      onScroll: () => {
        // The last event can come just after the strip is gone.
        if (!ref.current) return;
        setCenter(nearest());
        if (!isResting()) setMoving(true);
        stopMovingSoon();
        settleSoon();
      },
      onKeyDown: (e: KeyboardEvent) => {
        const items = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (!items) return;
        e.preventDefault();
        // The focused button may be about to leave the screen.
        ref.current!.focus({ preventScroll: true });
        moveBy(items);
      },
      onWheel: () => {
        heading.current = null;
      },
      onPointerDown: (e: PointerEvent) => {
        heading.current = null;
        suppressClick.current = false;
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        drag.current = { x: e.clientX, left: ref.current!.scrollLeft, from: nearest(), moved: false };
      },
      onPointerMove: (e: PointerEvent) => {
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
      },
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
      onClickCapture: (e: MouseEvent) => {
        if (suppressClick.current) e.stopPropagation();
        suppressClick.current = false;
      },
    },
  };
}
