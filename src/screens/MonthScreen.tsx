import { useState } from 'react';
import { addMonths, monthOf, monthsBetween } from '../logic/dates';
import { monthRange } from '../logic/goals';
import type { DateStr } from '../logic/types';
import { InHeader } from '../ui/components';
import { monthName, monthTitle } from '../ui/format';
import { useStore } from '../ui/hooks';
import { ItemStrip } from '../ui/ItemStrip';
import { GoalList } from './GoalList';

export function MonthScreen({ today }: { today: DateStr }) {
  const { data } = useStore();
  const thisMonth = monthOf(today);
  const [month, setMonth] = useState(thisMonth);
  // Fixed while the screen is open, so that deleting goals does not move the strip.
  const [{ min, max }] = useState(() => monthRange(data.monthGoals, today));
  const current = monthsBetween(min, thisMonth);
  return (
    <>
      <InHeader>
        <ItemStrip
          kind="Miesiąc"
          count={monthsBetween(min, max) + 1}
          start={current}
          current={current}
          render={(i) => {
            const m = addMonths(min, i);
            return <>{monthName(m)}<small>{m.slice(0, 4)}</small></>;
          }}
          name={(i) => monthTitle(addMonths(min, i))}
          onChange={(i) => setMonth(addMonths(min, i))}
        />
      </InHeader>
      <GoalList kind="month" period={month} today={today} />
    </>
  );
}
