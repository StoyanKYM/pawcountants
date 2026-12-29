import type { SQLiteDatabase } from 'expo-sqlite';

import { insertExpense, type NewExpense } from '@/db/expenses';
import { inTransaction } from '@/db/transaction';
import type { Payment } from '@/lib/payment';
import { getDue, getFollowingDate, type Schedule } from '@/lib/recurring';

export type NewRecurring = Schedule & {
  /** For example "Rent". Its expenses get this as their description. */
  name: string;
  /** Whole cents, or null when it is different every time, like electricity. */
  amount: number | null;
  currency: string;
  categoryId: number;
  /** Null, or left out, when the user did not say it. */
  paidWith?: Payment | null;
};

/** A payment that comes back every month or every year. */
export type Recurring = NewRecurring & {
  id: number;
  categoryName: string;
  /** Index in CategoryColors. */
  categoryColor: number;
};

const select = `
  SELECT
    recurring.id,
    recurring.name,
    recurring.amount,
    recurring.currency,
    recurring.category_id AS categoryId,
    recurring.every_months AS everyMonths,
    recurring.day,
    recurring.next_date AS nextDate,
    recurring.paid_with AS paidWith,
    categories.name AS categoryName,
    categories.color AS categoryColor
  FROM recurring
  JOIN categories ON categories.id = recurring.category_id`;

const order = 'ORDER BY recurring.next_date, recurring.name, recurring.id';

/** All of them, the next payment first. */
export function getRecurring(db: SQLiteDatabase) {
  return db.getAllAsync<Recurring>(`${select} ${order}`);
}

/** The ones that wait until the user enters the amount, the oldest first. */
export function getReminders(db: SQLiteDatabase, today: string) {
  return db.getAllAsync<Recurring>(
    `${select} WHERE recurring.amount IS NULL AND recurring.next_date <= ? ${order}`,
    today
  );
}

/** Adds the expenses with a fixed amount that came due, also after months without the app. */
async function addDue(db: SQLiteDatabase, today: string) {
  const fixed = await db.getAllAsync<Recurring & { amount: number }>(
    `${select} WHERE recurring.amount IS NOT NULL AND recurring.next_date <= ? ${order}`,
    today
  );

  for (const recurring of fixed) {
    const { id, name: description, amount, currency, categoryId, paidWith } = recurring;
    const { due, nextDate } = getDue(recurring, today);

    for (const date of due) {
      await insertExpense(db, { amount, currency, date, categoryId, description, paidWith });
    }
    await db.runAsync('UPDATE recurring SET next_date = ? WHERE id = ?', nextDate, id);
  }
}

/** Runs when the app is opened. A second run on the same day adds nothing. */
export function addDueExpenses(db: SQLiteDatabase, today: string) {
  return inTransaction(db, () => addDue(db, today));
}

/** Saves it, and adds its expenses up to today. */
export function addRecurring(db: SQLiteDatabase, recurring: NewRecurring, today: string) {
  return inTransaction(db, async () => {
    await db.runAsync(
      `INSERT INTO recurring
         (name, amount, currency, category_id, every_months, day, next_date, paid_with)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      recurring.name,
      recurring.amount,
      recurring.currency,
      recurring.categoryId,
      recurring.everyMonths,
      recurring.day,
      recurring.nextDate,
      recurring.paidWith ?? null
    );
    await addDue(db, today);
  });
}

/** Changes the payments from `nextDate` on. Expenses that were already added stay as they are. */
export function updateRecurring(
  db: SQLiteDatabase,
  id: number,
  recurring: NewRecurring,
  today: string
) {
  return inTransaction(db, async () => {
    await db.runAsync(
      `UPDATE recurring
       SET name = ?, amount = ?, currency = ?, category_id = ?, every_months = ?, day = ?,
         next_date = ?, paid_with = ?
       WHERE id = ?`,
      recurring.name,
      recurring.amount,
      recurring.currency,
      recurring.categoryId,
      recurring.everyMonths,
      recurring.day,
      recurring.nextDate,
      recurring.paidWith ?? null,
      id
    );
    await addDue(db, today);
  });
}

/** Stops the payments. Expenses that were already added stay. */
export function deleteRecurring(db: SQLiteDatabase, id: number) {
  return inTransaction(db, async () => {
    await db.runAsync('DELETE FROM recurring WHERE id = ?', id);
  });
}

async function moveToFollowingDate(db: SQLiteDatabase, reminder: Recurring) {
  await db.runAsync(
    'UPDATE recurring SET next_date = ? WHERE id = ?',
    getFollowingDate(reminder),
    reminder.id
  );
}

/** Leaves out the payment the reminder is for, and waits for the next one. */
export function skipReminder(db: SQLiteDatabase, reminder: Recurring) {
  return inTransaction(db, () => moveToFollowingDate(db, reminder));
}

/** Adds the expense that the reminder asked for. */
export function answerReminder(db: SQLiteDatabase, reminder: Recurring, expense: NewExpense) {
  return inTransaction(db, async () => {
    await insertExpense(db, expense);
    await moveToFollowingDate(db, reminder);
  });
}
