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
export async function insertExpense(
  db: SQLiteDatabase,
  expense: NewExpense,
  receipt: string | null = null
) {
  await db.runAsync(
    `INSERT INTO expenses (amount, currency, date, category_id, description, receipt)
     VALUES (?, ?, ?, ?, ?, ?)`,
    expense.amount,
    expense.currency,
    expense.date,
    expense.categoryId,
    expense.description,
    receipt
  );
}

/** `receipt` is the text of the QR code, if there is one. The same receipt cannot be added twice. */
export function addExpense(db: SQLiteDatabase, expense: NewExpense, receipt?: string) {
  return inTransaction(db, () => insertExpense(db, expense, receipt));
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

const select = `
  SELECT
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
  JOIN categories ON categories.id = expenses.category_id`;

type ExpenseRow = Omit<Expense, 'isSaving'> & { isSaving: number };

const toExpense = (row: ExpenseRow): Expense => ({ ...row, isSaving: row.isSaving === 1 });

/** Every expense in a month like "2026-12", newest day first. */
export async function getMonthExpenses(db: SQLiteDatabase, month: string) {
  const rows = await db.getAllAsync<ExpenseRow>(
    `${select}
     WHERE expenses.date BETWEEN ? AND ?
     ORDER BY expenses.date DESC, expenses.id DESC`,
    // Dates are compared as text, so this is right for shorter months too.
    `${month}-01`,
    `${month}-31`
  );
  return rows.map(toExpense);
}

/** The expense that was added from this receipt, or null. */
export async function getReceiptExpense(db: SQLiteDatabase, receipt: string) {
  const row = await db.getFirstAsync<ExpenseRow>(`${select} WHERE expenses.receipt = ?`, receipt);
  return row && toExpense(row);
}

/** The category of the last expense that came from this cash register, or null. */
export async function getLastCategoryId(db: SQLiteDatabase, register: string) {
  const row = await db.getFirstAsync<{ categoryId: number }>(
    `SELECT category_id AS categoryId FROM expenses
     WHERE receipt LIKE ? || '*%' -- the code of a receipt starts with the cash register
     ORDER BY id DESC
     LIMIT 1`,
    register
  );
  return row?.categoryId ?? null;
}
