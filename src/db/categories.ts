import type { SQLiteDatabase } from 'expo-sqlite';

import { CategoryColors } from '@/constants/theme';

export type Category = {
  /** Never changes, so expenses keep their category after a rename. */
  id: number;
  name: string;
  /** Index in CategoryColors. */
  color: number;
  /** How many expenses are in this category. */
  expenseCount: number;
};

export function getCategories(db: SQLiteDatabase) {
  return db.getAllAsync<Category>(
    `SELECT id, name, color,
       (SELECT COUNT(*) FROM expenses WHERE category_id = categories.id) AS expenseCount
     FROM categories
     ORDER BY position, id`
  );
}

/** Adds the category at the end, with the least used color, and gives its id. */
export async function addCategory(db: SQLiteDatabase, name: string) {
  const used = await db.getAllAsync<{ color: number }>('SELECT color FROM categories');
  const uses = CategoryColors.map((_, color) => used.filter((row) => row.color === color).length);
  const color = uses.indexOf(Math.min(...uses));

  const result = await db.runAsync(
    `INSERT INTO categories (name, color, position)
     VALUES (?, ?, (SELECT COALESCE(MAX(position), -1) + 1 FROM categories))`,
    name,
    color
  );
  return result.lastInsertRowId;
}

export async function renameCategory(db: SQLiteDatabase, id: number, name: string) {
  await db.runAsync('UPDATE categories SET name = ? WHERE id = ?', name, id);
}

/**
 * Deletes a category after moving its expenses to `moveToId`.
 * While it has expenses and no `moveToId` is given, the database refuses the delete.
 * The last category always stays, because every expense needs one.
 */
export async function deleteCategory(db: SQLiteDatabase, id: number, moveToId?: number) {
  await db.withTransactionAsync(async () => {
    if (moveToId !== undefined) {
      await db.runAsync('UPDATE expenses SET category_id = ? WHERE category_id = ?', moveToId, id);
    }
    await db.runAsync(
      'DELETE FROM categories WHERE id = ? AND (SELECT COUNT(*) FROM categories) > 1',
      id
    );
  });
}

/** Saves the order. `ids` holds the category ids, first to last. */
export async function saveCategoryOrder(db: SQLiteDatabase, ids: number[]) {
  await db.runAsync(
    `UPDATE categories
     SET position = COALESCE((SELECT key FROM json_each(?) WHERE value = categories.id), position)`,
    JSON.stringify(ids)
  );
}
