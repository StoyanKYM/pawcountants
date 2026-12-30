import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  addCategory,
  deleteCategory,
  getCategories,
  saveCategoryOrder,
  updateCategory,
  type Category,
  type NewCategory,
} from '@/db/categories';
import { useToday } from '@/hooks/use-today';
import { strings } from '@/i18n';
import { showError } from '@/lib/errors';

/** The categories in their saved order, and the actions that change them. */
export function useCategories() {
  const db = useSQLiteContext();
  const today = useToday();
  const [categories, setCategories] = useState<Category[]>([]);
  /** How many changes are not saved yet. */
  const waiting = useRef(0);

  const load = useCallback(
    () =>
      getCategories(db)
        .then((loaded) => {
          // During a change this is already out of date, and the end of the change loads again.
          if (waiting.current === 0) {
            setCategories(loaded);
          }
        })
        .catch(() => showError(strings.loadFailed)),
    [db]
  );

  // Load on every visit, because another tab may have changed the data.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // A new day can bring recurring expenses, and the categories count their expenses.
  useEffect(() => {
    load();
  }, [load, today]);

  /** Gives the result of the change, or undefined if it could not be saved. */
  async function save<Result>(change: Promise<Result>) {
    waiting.current++;
    let result: Result | undefined;
    try {
      result = await change;
    } catch {
      showError(strings.saveFailed);
    }
    waiting.current--;

    if (waiting.current === 0) {
      await load();
    }
    return result;
  }

  return {
    categories,
    /** Loads them again, after a change that was made elsewhere. */
    reload: load,
    /** Gives the id of the new category. */
    add: (category: NewCategory) => save(addCategory(db, category)),
    update: (id: number, category: NewCategory) => save(updateCategory(db, id, category)),
    /** Deletes a category. Its expenses, if any, move to the category `moveToId`. */
    remove: (id: number, moveToId?: number) => save(deleteCategory(db, id, moveToId)),
    /** Moves a category one place up (-1) or down (1). */
    move: (index: number, step: -1 | 1) => {
      const next = [...categories];
      const [moved] = next.splice(index, 1);
      next.splice(index + step, 0, moved);

      setCategories(next); // Show the new order at once, then save it.
      const ids = next.map((category) => category.id);
      save(saveCategoryOrder(db, ids));
    },
  };
}
