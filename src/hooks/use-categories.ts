import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';

import {
  addCategory,
  deleteCategory,
  getCategories,
  renameCategory,
  saveCategoryOrder,
  type Category,
} from '@/db/categories';
import { strings } from '@/i18n';

/** The categories in their saved order, and the actions that change them. */
export function useCategories() {
  const db = useSQLiteContext();
  const [categories, setCategories] = useState<Category[]>([]);
  const queue = useRef(Promise.resolve());
  const waiting = useRef(0);

  const load = useCallback(async () => {
    try {
      setCategories(await getCategories(db));
    } catch {
      Alert.alert(strings.loadFailed);
    }
  }, [db]);

  // Load on every visit, because another tab may have changed the data.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  /**
   * Runs changes one after another, so quick taps cannot overwrite each other.
   * Gives the result of the change, or undefined if it could not be saved.
   */
  function save<Result>(change: () => Promise<Result>) {
    waiting.current++;

    const saved = queue.current.then(async () => {
      let result: Result | undefined;
      try {
        result = await change();
      } catch {
        Alert.alert(strings.saveFailed);
      }
      waiting.current--;
      if (waiting.current === 0) {
        await load();
      }
      return result;
    });

    queue.current = saved.then(() => {});
    return saved;
  }

  return {
    categories,
    /** Gives the id of the new category. */
    add: (name: string) => save(() => addCategory(db, name)),
    rename: (id: number, name: string) => save(() => renameCategory(db, id, name)),
    /** Deletes a category. Its expenses, if any, move to the category `moveToId`. */
    remove: (id: number, moveToId?: number) => save(() => deleteCategory(db, id, moveToId)),
    /** Moves a category one place up (-1) or down (1). */
    move: (index: number, step: -1 | 1) => {
      const next = [...categories];
      const [moved] = next.splice(index, 1);
      next.splice(index + step, 0, moved);

      setCategories(next); // Show the new order at once, then save it.
      save(() =>
        saveCategoryOrder(
          db,
          next.map((category) => category.id)
        )
      );
    },
  };
}
