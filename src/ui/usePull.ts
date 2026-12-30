import { useEffect, useRef, type RefObject } from 'react';

/** How much more up or down than sideways the finger has to go. */
const VERTICAL = 1.2;

export interface PullHandlers {
  /** Which way the finger has to go: 1 is down, -1 is up. */
  direction: 1 | -1;
  /** Asked when the finger starts in that direction; false leaves the touch to the browser. */
  onStart: () => boolean;
  /** The way from the start, in px; never against the direction. */
  onMove: (distance: number) => void;
  /** Speed in px/ms, positive downwards. A cancelled touch ends with null. */
  onEnd: (distance: number, speed: number | null) => void;
}

/**
 * Pulling down or up with one finger. Touch events, as only they can take over from the browser's
 * scrolling (and refreshing) depending on the direction of the first move.
 */
export function usePull(ref: RefObject<HTMLElement | null>, handlers: PullHandlers | null) {
  const latest = useRef(handlers);
  latest.current = handlers;
  const enabled = handlers !== null;

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    let from: { x: number; y: number } | null = null;
    let pulling = false;
    let [y, time, distance] = [0, 0, 0];
    let speed: number | null = null;

    const end = (cancelled: boolean, now: number) => {
      from = null;
      if (!pulling) return;
      pulling = false;
      // Holding still before letting go is not a flick.
      latest.current?.onEnd(distance, cancelled ? null : now - time < 80 ? (speed ?? 0) : 0);
    };
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 1) return end(true, e.timeStamp);
      const touch = e.touches[0]!;
      from = { x: touch.clientX, y: touch.clientY };
    };
    const onTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0]!;
      const pull = latest.current;
      if (!from || !pull) return;
      if (!pulling) {
        const dx = Math.abs(touch.clientX - from.x);
        const dy = (touch.clientY - from.y) * pull.direction;
        if (dx === 0 && dy === 0) return;
        if (!e.cancelable || dy <= dx * VERTICAL || !pull.onStart()) return void (from = null);
        pulling = true;
        // Starts from where the finger is now, without a jump.
        from.y = y = touch.clientY;
        time = e.timeStamp;
        distance = 0;
        speed = null;
      }
      e.preventDefault();
      const elapsed = e.timeStamp - time;
      if (elapsed > 0) {
        const now = (touch.clientY - y) / elapsed;
        // Smoothed, as single events are uneven; a quick flick may have only a few of them.
        speed = speed === null ? now : speed * 0.4 + now * 0.6;
      }
      y = touch.clientY;
      time = e.timeStamp;
      distance = pull.direction * Math.max(0, (y - from.y) * pull.direction);
      pull.onMove(distance);
    };
    const onTouchEnd = (e: TouchEvent) => end(false, e.timeStamp);
    const onTouchCancel = (e: TouchEvent) => end(true, e.timeStamp);

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd);
    el.addEventListener('touchcancel', onTouchCancel);
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchCancel);
    };
  }, [ref, enabled]);
}
