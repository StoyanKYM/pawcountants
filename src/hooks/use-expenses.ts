import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import {
  addExpense,
  deleteExpense,
  getRecentExpenses,
  updateExpense,
  type Expense,
  type NewExpense,
} from '@/db/expenses';
import { strings } from '@/i18n';

const LIMIT = 50;

/** The latest expenses and the actions that change them. `expenses` is undefined while loading. */
export function useExpenses() {
  const db = useSQLiteContext();
  const [expenses, setExpenses] = useState<Expense[]>();

  const load = useCallback(async () => {
    try {
      setExpenses(await getRecentExpenses(db, LIMIT));
    } catch {
      Alert.alert(strings.loadFailed);
    }
  }, [db]);

  // Load on every visit, because categories can change in Settings.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  /** Fails only if the change was not saved, never because the list did not refresh. */
  async function save(change: Promise<void>) {
    await change;
    await load();
  }

  return {
    expenses,
    add: (expense: NewExpense) => save(addExpense(db, expense)),
    update: (id: number, expense: NewExpense) => save(updateExpense(db, id, expense)),
    remove: (id: number) => save(deleteExpense(db, id)),
  };
}
