import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';

import {
  addExpense,
  deleteExpense,
  getMonthExpenses,
  updateExpense,
  type Expense,
  type NewExpense,
} from '@/db/expenses';
import {
  addDueExpenses,
  answerReminder,
  getReminders,
  skipReminder,
  type Recurring,
} from '@/db/recurring';
import { useToday } from '@/hooks/use-today';
import { strings } from '@/i18n';
import { addMonths, toMonthText } from '@/lib/dates';

type Loaded = {
  month: string;
  expenses: Expense[];
  reminders: Recurring[];
};

/** The expenses of one month, and the actions that change them or go to another month. */
export function useExpenses() {
  const db = useSQLiteContext();
  const today = useToday();
  const currentMonth = toMonthText(today);
  /** Null means the current month, whichever that is by now. */
  const [chosenMonth, setChosenMonth] = useState<string | null>(null);
  const month = chosenMonth ?? currentMonth;
  const [loaded, setLoaded] = useState<Loaded>();
  const latestMonth = useRef(month);

  const load = useCallback(async () => {
    latestMonth.current = month;
    try {
      await addDueExpenses(db, today);
      const expenses = await getMonthExpenses(db, month);
      const reminders = await getReminders(db, today);
      // After quick taps on the arrows, an older answer can come last. Ignore it.
      if (latestMonth.current === month) {
        setLoaded({ month, expenses, reminders });
      }
    } catch {
      Alert.alert(strings.loadFailed);
    }
  }, [db, month, today]);

  // Load on every visit, because categories can change in Settings.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  /**
   * Shows the month of the changed expense, so the user always sees the result.
   * Fails only if the change was not saved, never because the list did not refresh.
   */
  async function save(change: Promise<void>, date: string) {
    await change;
    if (toMonthText(date) === month) {
      await load();
    } else {
      setChosenMonth(toMonthText(date));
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
    /** Goes to the previous (-1) or the next (1) month. */
    moveMonth: (step: -1 | 1) =>
      setChosenMonth((chosen) => {
        const next = addMonths(chosen ?? currentMonth, step);
        return next === currentMonth ? null : next;
      }),
    add: (expense: NewExpense) => save(addExpense(db, expense), expense.date),
    update: (id: number, expense: NewExpense) =>
      save(updateExpense(db, id, expense), expense.date),
    remove: ({ id, date }: Expense) => save(deleteExpense(db, id), date),
    /** Adds the expense that a reminder asked for. */
    answer: (reminder: Recurring, expense: NewExpense) =>
      save(answerReminder(db, reminder, expense), expense.date),
    skip: async (reminder: Recurring) => {
      await skipReminder(db, reminder);
      await load();
    },
  };
}
