import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { addExpense, getRecentExpenses, type Expense, type NewExpense } from '@/db/expenses';
import { strings } from '@/i18n';

const LIMIT = 50;

/** The latest expenses and the action that adds one. `expenses` is undefined while loading. */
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

  return {
    expenses,
    /** Fails only if the expense was not saved, never because the list did not refresh. */
    add: async (expense: NewExpense) => {
      await addExpense(db, expense);
      await load();
    },
  };
}
