import { useEffect, useRef, type RefObject } from 'react';

/** Finger movement after which the direction of a gesture is decided. */
const DECIDE_PX = 12;
/** How much more sideways than up or down a swipe has to be. */
const SIDEWAYS = 1.5;
/** Part of the screen to cross, or speed in px/ms of a shorter flick, to change the screen. */
const FAR = 0.3;
const FAST = 0.4;
const FLICK_PX = 40;
/** The first and last screens only give way a little. */
const RESISTANCE = 0.2;
const LEAVE_MS = 130;

/** Places with their own gestures or without a neighbour: the strips, the tab bar, dialogs. */
const EXCLUDED = 'header, nav, dialog, input, select, textarea:focus';

/**
 * Moves the screen with a finger dragged sideways, and changes it when released far enough.
 * The browser keeps vertical scrolling, see touch-action of #root.
 */
export function useScreenSwipe(options: {
  screen: RefObject<HTMLElement | null>;
  /** Is there a screen in this direction, 1 being the next one. */
  canMove: (direction: 1 | -1) => boolean;
  onMove: (direction: 1 | -1) => void;
}) {
  const latest = useRef(options);
  latest.current = options;

  useEffect(() => {
    let touch: { id: number; x: number; y: number; lastX: number; lastTime: number; speed: number } | null = null;
    let el: HTMLElement | null = null;
    let leaving = false;
    const calm = matchMedia('(prefers-reduced-motion: reduce)');

    const slide = (from: string, to: string, ms: number) =>
      el!.animate([{ transform: from }, { transform: to }], { duration: calm.matches ? 0 : ms, easing: 'ease-out' });
    const release = () => {
      el?.classList.remove('is-swiping');
      if (el) el.style.transform = '';
      el = null;
      touch = null;
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || leaving) return;
      if (!e.isPrimary) {
        // A second finger means something else, such as zooming.
        release();
        return;
      }
      release();
      if ((e.target as Element).closest?.(EXCLUDED)) return;
      touch = { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, lastTime: e.timeStamp, speed: 0 };
    };
    const onMove = (e: PointerEvent) => {
      if (!touch || e.pointerId !== touch.id || leaving) return;
      const dx = e.clientX - touch.x;
      const dy = e.clientY - touch.y;
      if (!el) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < DECIDE_PX) return;
        const sorting = document.querySelector('.is-sorting') !== null;
        if (sorting || Math.abs(dx) < Math.abs(dy) * SIDEWAYS) return void (touch = null);
        el = latest.current.screen.current;
        if (!el) return void (touch = null);
        el.classList.add('is-swiping');
        // Starts from where the finger is now, without a jump.
        touch.x = e.clientX;
      }
      const elapsed = e.timeStamp - touch.lastTime;
      if (elapsed > 0) touch.speed = (e.clientX - touch.lastX) / elapsed;
      touch.lastX = e.clientX;
      touch.lastTime = e.timeStamp;
      const offset = e.clientX - touch.x;
      const free = offset === 0 || latest.current.canMove(offset < 0 ? 1 : -1);
      el.style.transform = `translateX(${free ? offset : offset * RESISTANCE}px)`;
    };
    const onEnd = async (e: PointerEvent) => {
      if (!touch || e.pointerId !== touch.id) return;
      const moved = el;
      if (!moved || leaving) return release();
      const offset = touch.lastX - touch.x;
      const direction = offset < 0 ? 1 : -1;
      // Holding still before letting go is not a flick.
      const speed = e.timeStamp - touch.lastTime < 80 ? touch.speed * Math.sign(offset) : 0;
      const enough =
        e.type === 'pointerup' &&
        speed > -FAST &&
        (Math.abs(offset) > moved.offsetWidth * FAR || (speed > FAST && Math.abs(offset) > FLICK_PX));
      const from = moved.style.transform || 'none';
      if (!enough || !latest.current.canMove(direction)) {
        slide(from, 'none', 200);
        return release();
      }
      leaving = true;
      const away = `translateX(${-direction * 110}%)`;
      const animation = slide(from, away, LEAVE_MS);
      moved.style.transform = away;
      await animation.finished.catch(() => {});
      leaving = false;
      // The screen may have been changed from the tab bar in the meantime.
      if (moved.isConnected) latest.current.onMove(direction);
      release();
    };

    document.addEventListener('pointerdown', onDown);
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onEnd);
    document.addEventListener('pointercancel', onEnd);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onEnd);
      document.removeEventListener('pointercancel', onEnd);
    };
  }, []);
}
