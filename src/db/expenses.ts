import type { SQLiteDatabase } from 'expo-sqlite';

import { getSetting, insertSetting } from '@/db/settings';
import { inTransaction } from '@/db/transaction';
import { isPayment, type Payment } from '@/lib/payment';
import { getRest } from '@/lib/split';

/** A part of an expense that belongs to another category. */
export type NewPart = {
  /** Whole cents. */
  amount: number;
  categoryId: number;
};

export type NewExpense = {
  /** The whole amount in cents: 1250 is 12.50. */
  amount: number;
  /** For example "EUR". */
  currency: string;
  /** For example "2026-12-26". */
  date: string;
  categoryId: number;
  /** May be empty. */
  description: string;
  /** Null, or left out, when the user did not say it. */
  paidWith?: Payment | null;
  /** Leave out when nothing is split. Together they are less than the whole amount. */
  parts?: NewPart[];
};

type CategoryDetails = {
  categoryName: string;
  /** Index in CategoryColors. */
  categoryColor: number;
  /** Whether the category is for savings. */
  isSaving: boolean;
};

export type Part = NewPart & CategoryDetails;

export type Expense = NewExpense &
  CategoryDetails & { id: number; paidWith: Payment | null; parts: Part[] };

async function insertParts(
  db: SQLiteDatabase,
  expenseId: number,
  { amount: whole, parts = [] }: NewExpense
) {
  // The form checks this too. A negative rest would make every total wrong.
  if (getRest(whole, parts) <= 0) {
    throw new Error('The parts must be less than the whole amount.');
  }

  for (const { categoryId, amount } of parts) {
    await db.runAsync(
      'INSERT INTO expense_parts (expense_id, category_id, amount) VALUES (?, ?, ?)',
      expenseId,
      categoryId,
      amount
    );
  }
}

/** Only for use inside a transaction. Everywhere else use addExpense. */
export async function insertExpense(
  db: SQLiteDatabase,
  expense: NewExpense,
  receipt: string | null = null
) {
  const { lastInsertRowId } = await db.runAsync(
    `INSERT INTO expenses (amount, currency, date, category_id, description, paid_with, receipt)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    expense.amount,
    expense.currency,
    expense.date,
    expense.categoryId,
    expense.description,
    expense.paidWith ?? null,
    receipt
  );
  await insertParts(db, lastInsertRowId, expense);
}

/** `receipt` is the text of the QR code, if there is one. The same receipt cannot be added twice. */
export function addExpense(db: SQLiteDatabase, expense: NewExpense, receipt?: string) {
  return inTransaction(db, async () => {
    await insertExpense(db, expense, receipt);
    if (expense.paidWith) {
      await insertSetting(db, 'lastPayment', expense.paidWith);
    }
  });
}

/** What the user chose last. Rent that adds itself does not count, so it is not read from there. */
export async function getLastPayment(db: SQLiteDatabase) {
  const last = await getSetting(db, 'lastPayment');
  return isPayment(last) ? last : null;
}

/** Replaces everything in the expense except its id. */
export function updateExpense(db: SQLiteDatabase, id: number, expense: NewExpense) {
  return inTransaction(db, async () => {
    await db.runAsync(
      `UPDATE expenses
       SET amount = ?, currency = ?, date = ?, category_id = ?, description = ?, paid_with = ?
       WHERE id = ?`,
      expense.amount,
      expense.currency,
      expense.date,
      expense.categoryId,
      expense.description,
      expense.paidWith ?? null,
      id
    );
    await db.runAsync('DELETE FROM expense_parts WHERE expense_id = ?', id);
    await insertParts(db, id, expense);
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
    expenses.paid_with AS paidWith,
    categories.name AS categoryName,
    categories.color AS categoryColor,
    categories.is_saving AS isSaving,
    (
      SELECT json_group_array(json_object(
        'amount', part.amount,
        'categoryId', part.category_id,
        'categoryName', part.name,
        'categoryColor', part.color,
        'isSaving', part.is_saving
      ))
      FROM (
        SELECT expense_parts.amount, category_id, name, color, is_saving
        FROM expense_parts
        JOIN categories ON categories.id = category_id
        WHERE expense_id = expenses.id
        ORDER BY expense_parts.id
      ) AS part
    ) AS parts
  FROM expenses
  JOIN categories ON categories.id = expenses.category_id`;

/** SQLite has no true and false, only 1 and 0. */
type Row<Type> = Omit<Type, 'isSaving'> & { isSaving: number };
/** The parts come as JSON, so that an expense and its parts are always read together. */
type ExpenseRow = Omit<Row<Expense>, 'parts'> & { parts: string };

const toExpense = (row: ExpenseRow): Expense => ({
  ...row,
  isSaving: row.isSaving === 1,
  parts: JSON.parse(row.parts).map((part: Row<Part>) => ({
    ...part,
    isSaving: part.isSaving === 1,
  })),
});

/** Every expense in a month like "2026-12" or in a year like "2026", newest day first. */
export async function getExpenses(db: SQLiteDatabase, period: string) {
  const rows = await db.getAllAsync<ExpenseRow>(
    `${select}
     WHERE expenses.date BETWEEN ? AND ? || '-99'
     ORDER BY expenses.date DESC, expenses.id DESC`,
    // Dates are compared as text: "2026-12" < "2026-12-01" < "2026-12-99".
    period,
    period
  );
  return rows.map(toExpense);
}

/** The expenses of all years, newest day first. */
export async function getAllExpenses(db: SQLiteDatabase) {
  const rows = await db.getAllAsync<ExpenseRow>(
    `${select} ORDER BY expenses.date DESC, expenses.id DESC`
  );
  return rows.map(toExpense);
}

/** The expense that was added from this receipt, or null. */
export async function getReceiptExpense(db: SQLiteDatabase, receipt: string) {
  const row = await db.getFirstAsync<ExpenseRow>(`${select} WHERE expenses.receipt = ?`, receipt);
  return row && toExpense(row);
}

/** What the user bought before, as a suggestion for a new expense. */
export type KnownExpense = Pick<
  Expense,
  'description' | 'amount' | 'currency' | 'categoryId' | 'categoryName' | 'categoryColor'
> & {
  /** How many expenses have this description. */
  count: number;
};

/** Every description once, the latest first, with the amount and the category of its last use. */
export function getKnownExpenses(db: SQLiteDatabase) {
  return db.getAllAsync<KnownExpense>(
    `SELECT
       expenses.description,
       expenses.amount,
       expenses.currency,
       expenses.category_id AS categoryId,
       categories.name AS categoryName,
       categories.color AS categoryColor,
       known.count
     FROM (
       SELECT MAX(id) AS id, COUNT(*) AS count FROM expenses
       WHERE description <> ''
       GROUP BY description
     ) AS known
     JOIN expenses ON expenses.id = known.id
     JOIN categories ON categories.id = expenses.category_id
     ORDER BY expenses.id DESC`
  );
}

/** The category and the description of the last expense from this cash register, or null. */
export function getLastFromRegister(db: SQLiteDatabase, register: string) {
  return db.getFirstAsync<Pick<Expense, 'categoryId' | 'description'>>(
    `SELECT category_id AS categoryId, description FROM expenses
     WHERE receipt LIKE ? || '*%' -- the code of a receipt starts with the cash register
     ORDER BY id DESC
     LIMIT 1`,
    register
  );
}
