import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { getExpenses } from '@/db/expenses';
import { useLoaded } from '@/hooks/use-loaded';
import { useMonth } from '@/hooks/use-month';
import { useToday } from '@/hooks/use-today';
import { addMonths } from '@/lib/dates';
import { getReport } from '@/lib/report';

export type ReportKind = 'month' | 'year';

/** The report of one month or one year, and the actions that go to another one. */
export function useReport() {
  const db = useSQLiteContext();
  const today = useToday();
  const { month, showMonth, moveMonth } = useMonth();
  const [kind, setKind] = useState<ReportKind>('month');
  const months = kind === 'year' ? 12 : 1;

  const load = useCallback(async () => {
    /** A year is the start of its months: "2026" and "2026-12". */
    const toPeriod = (text: string) => (kind === 'year' ? text.slice(0, 4) : text);
    const period = toPeriod(month);
    const previous = toPeriod(addMonths(month, -months));

    return {
      kind,
      period,
      report: getReport(await getExpenses(db, period)),
      previous: { period: previous, spent: getReport(await getExpenses(db, previous)).spent },
      /** This month or year, or a later one. More expenses can still come. */
      isOngoing: period >= today.slice(0, period.length),
    };
  }, [db, kind, month, months, today]);
  const [loaded] = useLoaded(load);

  return {
    /** Undefined while the first report is loading. */
    loaded,
    /** Keeps the month, so that going to the year and back changes nothing. */
    showKind: setKind,
    /** Opens the report of a month like "2026-12". */
    showMonth: (chosen: string) => {
      showMonth(chosen);
      setKind('month');
    },
    /** Goes to the previous (-1) or the next (1) month or year. */
    move: (step: -1 | 1) => moveMonth(step * months),
  };
}
