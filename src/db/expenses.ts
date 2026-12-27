import type { SQLiteDatabase } from 'expo-sqlite';

import { inTransaction } from '@/db/transaction';

export type NewExpense = {
  /** Whole cents: 1250 is 12.50. */
  amount: number;
  /** For example "EUR". */
  currency: string;
  /** For example "2026-12-26". */
  date: string;
  categoryId: number;
  /** May be empty. */
  description: string;
};

export type Expense = NewExpense & {
  id: number;
  categoryName: string;
  /** Index in CategoryColors. */
  categoryColor: number;
  /** Whether its category is for savings. */
  isSaving: boolean;
};

/** Only for use inside a transaction. Everywhere else use addExpense. */
export async function insertExpense(db: SQLiteDatabase, expense: NewExpense) {
  await db.runAsync(
    `INSERT INTO expenses (amount, currency, date, category_id, description)
     VALUES (?, ?, ?, ?, ?)`,
    expense.amount,
    expense.currency,
    expense.date,
    expense.categoryId,
    expense.description
  );
}

export function addExpense(db: SQLiteDatabase, expense: NewExpense) {
  return inTransaction(db, () => insertExpense(db, expense));
}

/** Replaces everything in the expense except its id. */
export function updateExpense(db: SQLiteDatabase, id: number, expense: NewExpense) {
  return inTransaction(db, async () => {
    await db.runAsync(
      `UPDATE expenses
       SET amount = ?, currency = ?, date = ?, category_id = ?, description = ?
       WHERE id = ?`,
      expense.amount,
      expense.currency,
      expense.date,
      expense.categoryId,
      expense.description,
      id
    );
  });
}

export function deleteExpense(db: SQLiteDatabase, id: number) {
  return inTransaction(db, async () => {
    await db.runAsync('DELETE FROM expenses WHERE id = ?', id);
  });
}

/** Every expense in a month like "2026-12", newest day first. */
export async function getMonthExpenses(db: SQLiteDatabase, month: string): Promise<Expense[]> {
  const rows = await db.getAllAsync<Omit<Expense, 'isSaving'> & { isSaving: number }>(
    `SELECT
       expenses.id,
       expenses.amount,
       expenses.currency,
       expenses.date,
       expenses.category_id AS categoryId,
       expenses.description,
       categories.name AS categoryName,
       categories.color AS categoryColor,
       categories.is_saving AS isSaving
     FROM expenses
     JOIN categories ON categories.id = expenses.category_id
     WHERE expenses.date BETWEEN ? AND ?
     ORDER BY expenses.date DESC, expenses.id DESC`,
    // Dates are compared as text, so this is right for shorter months too.
    `${month}-01`,
    `${month}-31`
  );
  return rows.map((row) => ({ ...row, isSaving: row.isSaving === 1 }));
}
