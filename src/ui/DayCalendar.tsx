import { Flame } from 'lucide-react';
import { useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type Ref } from 'react';
import { addMonths, monthDays, monthOf, weekdayOf } from '../logic/dates';
import { dayResult, firstMonth } from '../logic/stats';
import type { AppData, DateStr } from '../logic/types';
import { resultShade } from './appearance';
import { closeDialog, isClosing } from './closeDialog';
import { IconButton } from './components';
import { WEEKDAYS, dayNumber, dayTitle, daysText, monthTitle, percent } from './format';
import { usePull } from './usePull';

/** Part of the panel to pull, or speed in px/ms of a shorter flick, to open or close it. */
const FAR = 0.25;
const FAST = 0.25;
const SLIDE_MS = 240;

/** For the finger that pulls the calendar out of the header. */
export interface CalendarHandle {
  pullTo: (distance: number) => void;
  release: (distance: number, speed: number | null) => void;
}

/** A month of days with the share of habits done on each. Comes down from the top of the screen. */
export function DayCalendar(props: {
  data: AppData;
  today: DateStr;
  streak: number;
  theme: 'light' | 'dark';
  /** Pulled out with a finger: starts hidden and follows it. */
  isPulled: boolean;
  handle: Ref<CalendarHandle>;
  onPick: (date: DateStr) => void;
  onClose: () => void;
}) {
  const { data, today } = props;
  const ref = useRef<HTMLDialogElement>(null);
  const [month, setMonth] = useState(monthOf(today));

  /** Moves the panel up by so many px, with less shade over the page. */
  const place = (hidden: number) => {
    const el = ref.current;
    if (!el) return;
    // The opening animation would get in the way.
    el.dataset.pulled = 'true';
    el.style.transform = `translateY(${-hidden}px)`;
    el.style.setProperty('--shown', String(1 - hidden / el.offsetHeight));
  };
  /** From where the finger left it, to fully open or closed. */
  const settle = (hidden: number, open: boolean) => {
    const el = ref.current;
    if (!el || isClosing(el)) return;
    const height = el.offsetHeight;
    const end = open ? 0 : height;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    place(end);
    if (!open) el.style.pointerEvents = 'none';
    const slide = el.animate(
      [{ transform: `translateY(${-hidden}px)` }, { transform: `translateY(${-end}px)` }],
      { duration: calm ? 0 : SLIDE_MS, easing: 'cubic-bezier(0.22, 0.8, 0.3, 1)' },
    );
    if (!open) slide.onfinish = () => el.close();
  };

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || el.open) return;
    el.showModal();
    el.focus({ preventScroll: true });
  }, []);

  useImperativeHandle(props.handle, () => ({
    pullTo: (distance) => {
      const height = ref.current?.offsetHeight ?? 0;
      place(Math.max(0, height - distance));
    },
    release: (distance, speed) => {
      const height = ref.current?.offsetHeight ?? 0;
      const open = speed !== null && speed > -FAST && (distance > height * FAR || speed > FAST);
      settle(Math.max(0, height - distance), open);
    },
  }));

  usePull(ref, {
    direction: -1,
    // On a low screen the panel itself may have more to scroll.
    onStart: () => {
      const el = ref.current;
      return el !== null && !isClosing(el) && el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
    },
    onMove: (distance) => place(-distance),
    onEnd: (distance, speed) => {
      const height = ref.current?.offsetHeight ?? 0;
      settle(-distance, !(speed !== null && speed < FAST && (-distance > height * FAR || speed < -FAST)));
    },
  });

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      className="day-calendar"
      data-pulled={props.isPulled || undefined}
      aria-label="Kalendarz nawyków"
      onClose={props.onClose}
      onCancel={(e) => {
        e.preventDefault();
        void closeDialog(ref.current);
      }}
      onPointerDown={(e) => {
        if (e.target === ref.current && e.clientY > ref.current.getBoundingClientRect().bottom) void closeDialog(ref.current);
      }}
    >
      <div className="day-calendar-head">
        <IconButton icon="close" label="Zamknij" onClick={() => void closeDialog(ref.current)} />
        <p className="streak">
          <Flame aria-hidden="true" />
          <span aria-hidden="true">{props.streak}</span>
          <span className="visually-hidden">Seria: {daysText(props.streak)} z rzędu</span>
        </p>
      </div>
      <div className="day-calendar-month">
        <IconButton
          icon="prev"
          label="Poprzedni miesiąc"
          disabled={month <= firstMonth(data, today)}
          onClick={() => setMonth(addMonths(month, -1))}
        />
        <h2 aria-live="polite">{monthTitle(month)}</h2>
        <IconButton
          icon="next"
          label="Następny miesiąc"
          disabled={month >= monthOf(today)}
          onClick={() => setMonth(addMonths(month, 1))}
        />
      </div>
      <div className="day-calendar-grid">
        {WEEKDAYS.map((d) => <span key={d} className="day-name" aria-hidden="true">{d}</span>)}
        {monthDays(month).map((date, i) => {
          const ratio = dayResult(data.habits, data.days, date, today);
          const shade = ratio === null ? null : resultShade(data.accent, props.theme, ratio);
          return (
            <button
              key={date}
              type="button"
              className={ratio === null ? 'is-empty' : undefined}
              style={{
                gridColumnStart: i === 0 ? weekdayOf(date) + 1 : undefined,
                ...(shade && { '--shade': shade.fill, '--on-shade': shade.text }),
              } as CSSProperties}
              aria-current={date === today ? 'date' : undefined}
              aria-label={ratio === null ? dayTitle(date) : `${dayTitle(date)}, ${percent(ratio)}`}
              onClick={() => {
                props.onPick(date);
                void closeDialog(ref.current);
              }}
            >
              {dayNumber(date)}
              {ratio !== null && <small>{percent(ratio)}</small>}
            </button>
          );
        })}
      </div>
    </dialog>
  );
}
