import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import {
  addExpense,
  deleteExpense,
  getExpenses,
  updateExpense,
  type Expense,
  type NewExpense,
} from '@/db/expenses';
import {
  answerReminder,
  getReminders,
  skipReminder,
  type Recurring,
} from '@/db/recurring';
import { useLoaded } from '@/hooks/use-loaded';
import { useMonth } from '@/hooks/use-month';
import { useToday } from '@/hooks/use-today';
import { toMonthText } from '@/lib/dates';

/** The expenses of one month, and the actions that change them or go to another month. */
export function useExpenses() {
  const db = useSQLiteContext();
  const today = useToday();
  const { month, showMonth, moveMonth } = useMonth();

  const load = useCallback(
    async () => ({
      month,
      expenses: await getExpenses(db, month),
      reminders: await getReminders(db, today),
    }),
    [db, month, today]
  );
  const [loaded, reload] = useLoaded(load);

  /**
   * Shows the month of the changed expense, so the user always sees the result.
   * Fails only if the change was not saved, never because the list did not refresh.
   */
  async function save(change: Promise<void>, date: string) {
    await change;
    if (toMonthText(date) === month) {
      await reload();
    } else {
      showMonth(toMonthText(date));
    }
  }

  const shownMonth = loaded?.month ?? month;

  return {
    /** The month that is on the screen. It changes together with its expenses. */
    month: shownMonth,
    /** Newest first, or undefined while the first month is loading. */
    expenses: loaded?.expenses,
    /** What waits for an amount, from this month or before it. The oldest is first. */
    reminders: (loaded?.reminders ?? []).filter(
      ({ nextDate }) => toMonthText(nextDate) <= shownMonth
    ),
    moveMonth,
    add: (expense: NewExpense) => save(addExpense(db, expense), expense.date),
    update: (id: number, expense: NewExpense) =>
      save(updateExpense(db, id, expense), expense.date),
    remove: ({ id, date }: Expense) => save(deleteExpense(db, id), date),
    /** Adds the expense that a reminder asked for. */
    answer: (reminder: Recurring, expense: NewExpense) =>
      save(answerReminder(db, reminder, expense), expense.date),
    skip: async (reminder: Recurring) => {
      await skipReminder(db, reminder);
      await reload();
    },
  };
}
