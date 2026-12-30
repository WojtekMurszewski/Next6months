import { useState, type ReactNode } from 'react';
import { addMonths, monthDays, monthOf, monthsBetween, weekStartOf } from '../logic/dates';
import { isActiveOn } from '../logic/habits';
import { weekResult, type WeekResult } from '../logic/report';
import {
  cellState, firstMonth, habitMonth, monthWeeks, weeklyMonth, type MonthResult,
} from '../logic/stats';
import type { DateStr } from '../logic/types';
import { isActiveInWeek } from '../logic/weekly';
import { ItemIcon } from '../ui/AppearancePicker';
import { appearanceOf, tint, type ItemKind } from '../ui/appearance';
import { Cat } from '../ui/Cat';
import { InHeader, ProgressBar } from '../ui/components';
import { changeText, monthName, monthTitle, percent, weekRange } from '../ui/format';
import { HabitSheet, WeeklyGoalSheet } from '../ui/MonthSheets';
import { ReportSheet } from '../ui/ReportSheet';
import { useStore } from '../ui/hooks';
import { ItemStrip } from '../ui/ItemStrip';

type View = 'day' | 'week';
const VIEWS: [View, string][] = [['day', 'Dzień'], ['week', 'Tydzień']];

export function SummaryScreen({ today }: { today: DateStr }) {
  const { data } = useStore();
  const thisMonth = monthOf(today);
  const first = firstMonth(data, today);
  const [chosen, setMonth] = useState(thisMonth);
  const month = chosen < first ? first : chosen;
  const [view, setView] = useState<View>('day');
  /** Id of the habit or weekly goal with its details open. */
  const [openId, setOpenId] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);

  const dates = monthDays(month).filter((d) => d <= today);
  const weeks = monthWeeks(month);
  const habits = data.habits.filter((h) => dates.some((d) => isActiveOn(h, d)));
  const goals = data.weeklyGoals.filter((g) => weeks.some((w) => w <= today && isActiveInWeek(g, w)));
  // Nothing to show here, and nothing for the report either.
  const isEmpty = habits.length === 0 && goals.length === 0
    && ![...data.yearGoals, ...data.monthGoals].some((g) => g.entries.some((e) => monthOf(e.date) === month));
  const openHabit = habits.find((h) => h.id === openId);
  const openGoal = goals.find((g) => g.id === openId);
  const close = () => setOpenId(null);

  return (
    <>
      <InHeader>
        <ItemStrip
          // Data can appear in an earlier month, e.g. when a habit gets an earlier start.
          key={first}
          kind="Miesiąc"
          count={monthsBetween(first, thisMonth) + 1}
          start={monthsBetween(first, month)}
          current={monthsBetween(first, thisMonth)}
          render={(i) => {
            const m = addMonths(first, i);
            return <>{monthName(m)}<small>{m.slice(0, 4)}</small></>;
          }}
          name={(i) => monthTitle(addMonths(first, i))}
          onChange={(i) => setMonth(addMonths(first, i))}
        />
      </InHeader>
      {isEmpty && <Cat pose="summary" />}
      {!isEmpty && <div className="segments" role="group" aria-label="Co pokazać">
        {VIEWS.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={view === key} onClick={() => setView(key)}>{label}</button>
        ))}
      </div>}

      {!isEmpty && view === 'day' && (habits.length === 0 ? (
        <Cat pose="summary" caption="Kot szukał, ale nic tu jeszcze nie ma." />
      ) : (
        <>
          <MonthTotal result={habitMonth(data.habits, data.days, month, today)} view={view} />
          <ul className="list month-rows">
            {habits.map((h) => (
              <Row key={h.id} item={h} kind="habit" ratio={habitMonth([h], data.days, month, today).ratio} onOpen={() => setOpenId(h.id)}>
                <span className="month-row">
                  {monthDays(month).map((d) => (
                    <span key={d} className={`cell ${cellState(h, data.days, d, today)}`} />
                  ))}
                </span>
              </Row>
            ))}
          </ul>
          <div className="legend">
            <span><i className="cell done" /> zrobione</span>
            <span><i className="cell missed" /> niezrobione</span>
            <span><i className="cell off" /> bez planu</span>
          </div>
        </>
      ))}

      {!isEmpty && view === 'week' && (goals.length === 0 ? (
        <Cat pose="summary" caption="Kot szukał, ale nic tu jeszcze nie ma." />
      ) : (
        <>
          <MonthTotal result={weeklyMonth(data.weeklyGoals, data.days, month, today)} view={view} />
          <ul className="list month-rows">
            {goals.map((g) => (
              <Row key={g.id} item={g} kind="weekly" ratio={weeklyMonth([g], data.days, month, today).ratio} onOpen={() => setOpenId(g.id)}>
                <span className="week-blocks">
                  {weeks.map((w) => (
                    <WeekBlock key={w} week={weekResult(g, data, w, today)} isNow={w === weekStartOf(today)} />
                  ))}
                </span>
              </Row>
            ))}
          </ul>
        </>
      ))}

      <button type="button" className="button report-button" disabled={isEmpty} onClick={() => setReporting(true)}>
        Pobierz raport
      </button>

      {openHabit && <HabitSheet habit={openHabit} days={data.days} month={month} today={today} onClose={close} />}
      {openGoal && <WeeklyGoalSheet goal={openGoal} days={data.days} month={month} today={today} onClose={close} />}
      {reporting && <ReportSheet month={month} today={today} onClose={() => setReporting(false)} />}
    </>
  );
}

function MonthTotal({ result, view }: { result: MonthResult; view: View }) {
  return (
    <section className="week-total">
      <div className="section-head">
        <h2>Cały miesiąc</h2>
        <strong className="big-number">{result.ratio === null ? '–' : percent(result.ratio)}</strong>
      </div>
      <ProgressBar ratio={result.ratio ?? 0} label="Wykonanie w całym miesiącu" />
      {result.change !== null && <p className="hint">{changeText(result.change, result.comparedFirst, view)}</p>}
    </section>
  );
}

/** One big button: the details are the only thing to open here, nothing is ticked. */
function Row(props: {
  item: { name: string; icon?: string; color?: string };
  kind: ItemKind;
  ratio: number | null;
  onOpen: () => void;
  children: ReactNode;
}) {
  const { item, kind, ratio } = props;
  return (
    <li className="tinted" style={tint(appearanceOf(item, kind).color)}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`${item.name}${ratio === null ? '' : `, ${percent(ratio)}`}. Pokaż cały miesiąc`}
        onClick={props.onOpen}
      >
        <span className="month-row-head">
          <ItemIcon item={item} kind={kind} />
          <span className="name">{item.name}</span>
          <strong>{ratio === null ? '–' : percent(ratio)}</strong>
        </span>
        {props.children}
      </button>
    </li>
  );
}

/** Above so many a single part would be too thin to see. */
const MAX_PARTS = 7;

function WeekBlock({ week, isNow }: { week: WeekResult; isNow: boolean }) {
  const { done, target } = week;
  const parts = target === null || target > MAX_PARTS ? 1 : target;
  return (
    <span className={isNow ? 'week-block is-now' : 'week-block'}>
      <small>{weekRange(week.start)}</small>
      <span className="week-parts">
        {target === null ? (
          <span className="cell off" />
        ) : parts === 1 ? (
          <span className="cell missed"><span className="cell done" style={{ width: percent(Math.min(1, done / target)) }} /></span>
        ) : (
          Array.from({ length: parts }, (_, i) => <span key={i} className={i < done ? 'cell done' : 'cell missed'} />)
        )}
      </span>
      <b>{target === null ? '–' : `${done}/${target}`}</b>
    </span>
  );
}
