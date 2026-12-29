import { useEffect, useRef, type RefObject } from 'react';
import { flushSync } from 'react-dom';

/** Finger movement after which the direction of a gesture is decided. */
const DECIDE_PX = 10;
/** How much more sideways than up or down a swipe has to be. */
const SIDEWAYS = 1.5;
/** Part of the screen to cross, or speed in px/ms of a shorter flick, to change the page. */
const FAR = 0.3;
const FAST = 0.35;
const FLICK_PX = 30;
/** The first and last pages only give way a little. */
const RESISTANCE = 0.2;
/** The rest of the way is covered at least this fast, in px/ms, within these limits. */
const MIN_SPEED = 1.1;
const [SHORTEST_MS, LONGEST_MS] = [140, 300];
const EASING = 'cubic-bezier(0.22, 0.8, 0.3, 1)';

/** Places with their own gestures or without a neighbour: the strips, the tab bar, dialogs. */
const EXCLUDED = 'header, nav, dialog, input, select, textarea:focus';

interface Touch {
  id: number;
  x: number;
  y: number;
  lastX: number;
  lastTime: number;
  speed: number;
}

/**
 * Slides whole pages with a finger. The neighbours are already drawn beside the current page, see
 * .page in styles.css, so only their position changes here, without React. With the header in view
 * it stays in place, and only its strip and the content below it move.
 * The browser keeps vertical scrolling, see touch-action of #root.
 */
export function usePageSwipe(pages: RefObject<HTMLElement | null>, onMove: (direction: 1 | -1) => void) {
  const latest = useRef(onMove);
  latest.current = onMove;

  useEffect(() => {
    let touch: Touch | null = null;
    /** The current page and its neighbours with their places, while they are moving. */
    let moving: { el: HTMLElement; place: -1 | 0 | 1 }[] = [];
    /** Ends the animation after a release at once. */
    let finish: (() => void) | null = null;

    const body = (state: string) => pages.current?.querySelector<HTMLElement>(`:scope > .is-${state} > .page-body`);
    /** Pages are as wide as the column, together with its margins. */
    const width = () => document.getElementById('root')!.clientWidth;
    const has = (direction: 1 | -1) => moving.some((p) => p.place === direction);
    const at = (place: number, offset: number) => `translateX(${place * width() + offset}px)`;

    const start = () => {
      moving = [];
      const still = pages.current?.dataset.still !== undefined;
      for (const [state, place] of [['before', -1], ['current', 0], ['after', 1]] as const) {
        const el = body(state);
        if (!el) continue;
        if (!still) {
          moving.push({ el, place });
          continue;
        }
        for (const part of el.querySelectorAll<HTMLElement>('.header-strip, .page-content')) {
          moving.push({ el: part, place });
        }
      }
      pages.current?.classList.add('is-swiping');
    };
    const reset = () => {
      for (const { el } of moving) el.style.transform = '';
      moving = [];
      pages.current?.classList.remove('is-swiping');
      prepare();
    };
    /** Set before a swipe, as laying out the neighbours differently would hold up its start. */
    const prepare = () => {
      if (moving.length === 0) pages.current?.toggleAttribute('data-still', scrollY <= 0);
    };

    /** Slides from the released position to the chosen page, then makes it the current one. */
    const land = (offset: number, direction: 1 | -1 | 0, speed: number) => {
      const end = -direction * width();
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const time = Math.abs(end - offset) / Math.max(MIN_SPEED, Math.abs(speed));
      const duration = calm ? 0 : Math.min(LONGEST_MS, Math.max(SHORTEST_MS, time));
      const animations = moving.map(({ el, place }) =>
        el.animate([{ transform: at(place, offset) }, { transform: at(place - direction, 0) }], {
          duration, easing: EASING, fill: 'forwards',
        }),
      );
      finish = () => {
        finish = null;
        // In one go, so that no frame shows the pages out of place.
        if (direction) flushSync(() => latest.current(direction));
        reset();
        animations.forEach((a) => a.cancel());
      };
      const mine = finish;
      animations[0]!.onfinish = () => finish === mine && mine();
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return;
      // A new touch does not wait for the previous slide.
      finish?.();
      if (!e.isPrimary) {
        // A second finger means something else, such as zooming.
        reset();
        touch = null;
        return;
      }
      if ((e.target as Element).closest?.(EXCLUDED)) return void (touch = null);
      touch = { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, lastTime: e.timeStamp, speed: 0 };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!touch || e.pointerId !== touch.id) return;
      if (moving.length === 0) {
        const dx = Math.abs(e.clientX - touch.x);
        const dy = Math.abs(e.clientY - touch.y);
        if (Math.max(dx, dy) < DECIDE_PX) return;
        // Holding a row and moving it has nothing to do with pages.
        const sorting = document.querySelector('.is-sorting') !== null;
        if (sorting || dx < dy * SIDEWAYS) return void (touch = null);
        start();
        // Starts from where the finger is now, without a jump.
        touch.x = e.clientX;
      }
      const elapsed = e.timeStamp - touch.lastTime;
      // Smoothed, as single events are uneven.
      if (elapsed > 0) touch.speed = touch.speed * 0.4 + ((e.clientX - touch.lastX) / elapsed) * 0.6;
      touch.lastX = e.clientX;
      touch.lastTime = e.timeStamp;
      const offset = offsetOf(touch);
      for (const { el, place } of moving) el.style.transform = at(place, offset);
    };
    const offsetOf = ({ x, lastX }: Touch) => {
      const offset = lastX - x;
      return offset === 0 || has(offset < 0 ? 1 : -1) ? offset : offset * RESISTANCE;
    };
    const onEnd = (e: PointerEvent) => {
      if (!touch || e.pointerId !== touch.id) return;
      const released = touch;
      touch = null;
      if (moving.length === 0) return;
      const offset = offsetOf(released);
      const direction = offset < 0 ? 1 : -1;
      // Holding still before letting go is not a flick.
      const speed = e.timeStamp - released.lastTime < 80 ? released.speed : 0;
      const forward = speed * Math.sign(offset);
      const enough =
        e.type === 'pointerup' &&
        has(direction) &&
        forward > -FAST &&
        (Math.abs(offset) > width() * FAR || (forward > FAST && Math.abs(offset) > FLICK_PX));
      land(offset, enough ? direction : 0, speed);
    };

    prepare();
    document.addEventListener('scroll', prepare, { passive: true });
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerup', onEnd);
    document.addEventListener('pointercancel', onEnd);
    return () => {
      document.removeEventListener('scroll', prepare);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerup', onEnd);
      document.removeEventListener('pointercancel', onEnd);
    };
  }, [pages]);
}
