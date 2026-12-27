import { useState } from 'react';

import { useToday } from '@/hooks/use-today';
import { addMonths, toMonthText } from '@/lib/dates';

/** The month that the user looks at. It starts with the current one. */
export function useMonth() {
  const currentMonth = toMonthText(useToday());
  /** Null means the current month, whichever that is by now, so it moves on with the calendar. */
  const [chosen, setChosen] = useState<string | null>(null);
  const toChoice = (month: string) => (month === currentMonth ? null : month);

  return {
    month: chosen ?? currentMonth,
    showMonth: (month: string) => setChosen(toChoice(month)),
    /** Goes some months back (below zero) or forward. */
    moveMonth: (months: number) =>
      setChosen((before) => toChoice(addMonths(before ?? currentMonth, months))),
  };
}
