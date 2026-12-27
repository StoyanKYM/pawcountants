import type { SQLiteDatabase } from 'expo-sqlite';

import { CategoryColors } from '@/constants/theme';
import { inTransaction } from '@/db/transaction';

export type NewCategory = {
  name: string;
  /** Money put aside, like investments. It is counted apart from spending. */
  isSaving: boolean;
};

export type Category = NewCategory & {
  /** Never changes, so expenses keep their category after a rename. */
  id: number;
  /** Index in CategoryColors. */
  color: number;
  /** How many expenses are in this category, also with only a part of them. */
  expenseCount: number;
  recurringCount: number;
};

export async function getCategories(db: SQLiteDatabase): Promise<Category[]> {
  const rows = await db.getAllAsync<Omit<Category, 'isSaving'> & { isSaving: number }>(
    `SELECT id, name, color, is_saving AS isSaving,
       (
         SELECT COUNT(*) FROM expenses
         WHERE category_id = categories.id
           OR id IN (SELECT expense_id FROM expense_parts WHERE category_id = categories.id)
       ) AS expenseCount,
       (SELECT COUNT(*) FROM recurring WHERE category_id = categories.id) AS recurringCount
     FROM categories
     ORDER BY position, id`
  );
  // SQLite has no true and false, only 1 and 0.
  return rows.map((row) => ({ ...row, isSaving: row.isSaving === 1 }));
}

/** Adds the category at the end, with the least used color, and gives its id. */
export function addCategory(db: SQLiteDatabase, { name, isSaving }: NewCategory) {
  return inTransaction(db, async () => {
    const used = await db.getAllAsync<{ color: number }>('SELECT color FROM categories');
    const uses = CategoryColors.map((_, color) => used.filter((row) => row.color === color).length);
    const color = uses.indexOf(Math.min(...uses));

    const result = await db.runAsync(
      `INSERT INTO categories (name, is_saving, color, position)
       VALUES (?, ?, ?, (SELECT COALESCE(MAX(position), -1) + 1 FROM categories))`,
      name,
      Number(isSaving),
      color
    );
    return result.lastInsertRowId;
  });
}

export function updateCategory(
  db: SQLiteDatabase,
  id: number,
  { name, isSaving }: NewCategory
) {
  return inTransaction(db, async () => {
    await db.runAsync(
      'UPDATE categories SET name = ?, is_saving = ? WHERE id = ?',
      name,
      Number(isSaving),
      id
    );
  });
}

/**
 * Deletes a category after moving its expenses, their parts and the recurring ones to `moveToId`.
 * While it has any and no `moveToId` is given, the database refuses the delete.
 * The last category always stays, because every expense needs one.
 */
export function deleteCategory(db: SQLiteDatabase, id: number, moveToId?: number) {
  return inTransaction(db, async () => {
    if (moveToId !== undefined) {
      for (const table of ['expenses', 'expense_parts', 'recurring']) {
        await db.runAsync(
          `UPDATE ${table} SET category_id = ? WHERE category_id = ?`,
          moveToId,
          id
        );
      }
    }
    await db.runAsync(
      'DELETE FROM categories WHERE id = ? AND (SELECT COUNT(*) FROM categories) > 1',
      id
    );
  });
}

/** Saves the order. `ids` holds the category ids, first to last. */
export function saveCategoryOrder(db: SQLiteDatabase, ids: number[]) {
  return inTransaction(db, async () => {
    await db.runAsync(
      `UPDATE categories
       SET position =
         COALESCE((SELECT key FROM json_each(?) WHERE value = categories.id), position)`,
      JSON.stringify(ids)
    );
  });
}
