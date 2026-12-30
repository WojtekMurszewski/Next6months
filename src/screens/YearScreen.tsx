import { useState } from 'react';
import { yearOf } from '../logic/dates';
import { yearRange } from '../logic/goals';
import type { DateStr } from '../logic/types';
import { InHeader } from '../ui/components';
import { useStore } from '../ui/hooks';
import { ItemStrip } from '../ui/ItemStrip';
import { GoalList } from './GoalList';

export function YearScreen({ today }: { today: DateStr }) {
  const { data } = useStore();
  const thisYear = yearOf(today);
  const [year, setYear] = useState(thisYear);
  // Fixed while the screen is open, so that deleting goals does not move the strip.
  const [{ min, max }] = useState(() => yearRange(data.yearGoals, today));
  return (
    <>
      <InHeader>
        <ItemStrip
          kind="Rok"
          count={max - min + 1}
          start={thisYear - min}
          current={thisYear - min}
          render={(i) => min + i}
          name={(i) => String(min + i)}
          onChange={(i) => setYear(min + i)}
        />
      </InHeader>
      <GoalList kind="year" period={String(year)} today={today} />
    </>
  );
}
