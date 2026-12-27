import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import type { Category } from '@/db/categories';
import {
  addRecurring,
  deleteRecurring,
  getRecurring,
  updateRecurring,
  type NewRecurring,
  type Recurring,
} from '@/db/recurring';
import { strings } from '@/i18n';
import { toDateText } from '@/lib/dates';

/**
 * The recurring expenses, and the actions that change them. The categories load on every visit
 * and after every change, and this list follows them. So `onChange` must load them again.
 */
export function useRecurring(categories: Category[], onChange: () => Promise<void>) {
  const db = useSQLiteContext();
  const [recurring, setRecurring] = useState<Recurring[]>([]);

  useEffect(() => {
    let isLatest = true;
    getRecurring(db)
      .then((loaded) => isLatest && setRecurring(loaded))
      .catch(() => Alert.alert(strings.loadFailed));
    return () => {
      isLatest = false;
    };
  }, [db, categories]);

  /** Fails only if the change was not saved, never because the list did not refresh. */
  async function save(change: Promise<void>) {
    await change;
    await onChange();
  }

  const today = () => toDateText(new Date());

  return {
    /** The next payment first. */
    recurring,
    add: (added: NewRecurring) => save(addRecurring(db, added, today())),
    update: (id: number, changed: NewRecurring) =>
      save(updateRecurring(db, id, changed, today())),
    remove: (id: number) => save(deleteRecurring(db, id)),
  };
}
