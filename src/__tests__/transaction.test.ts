import type { SQLiteDatabase } from 'expo-sqlite';

import { addCategory, getCategories } from '@/db/categories';
import { prepareDatabase } from '@/db/database';
import { addExpense, getMonthExpenses } from '@/db/expenses';
import { saveSetting } from '@/db/settings';
import { inTransaction } from '@/db/transaction';

const { openTestDatabase } = jest.requireMock('expo-sqlite');

let db: SQLiteDatabase;

const pause = () => new Promise<void>((resolve) => setImmediate(resolve));
const expense = {
  amount: 1250,
  currency: 'EUR',
  date: '2026-12-26',
  categoryId: 1,
  description: 'Barber',
};

beforeEach(async () => {
  db = openTestDatabase();
  await prepareDatabase(db);
});

test('a saved change is not lost when another one fails at the same time', async () => {
  const failing = inTransaction(db, async () => {
    await pause();
    await pause();
    throw new Error('disk full');
  });
  await pause(); // By now the failing one is in the middle of its work.
  const saved = addExpense(db, expense);

  await expect(failing).rejects.toThrow('disk full');
  await saved;
  expect(await getMonthExpenses(db, '2026-12')).toHaveLength(1);
});

test('a change that fails leaves nothing behind, and the next one still works', async () => {
  const failing = inTransaction(db, async () => {
    await db.execAsync('DELETE FROM categories');
    throw new Error('disk full');
  });
  await expect(failing).rejects.toThrow('disk full');
  expect(await getCategories(db)).toHaveLength(8);

  await addExpense(db, expense);
  expect(await getMonthExpenses(db, '2026-12')).toHaveLength(1);
});

test('changes run in the order of the calls, and each gives its own result', async () => {
  const [first, second] = await Promise.all([
    addCategory(db, { name: 'First', isSaving: false }),
    addCategory(db, { name: 'Second', isSaving: false }),
    saveSetting(db, 'appearance', 'dark'),
    saveSetting(db, 'appearance', 'light'),
  ]);

  expect((await getCategories(db)).slice(-2)).toMatchObject([
    { id: first, name: 'First' },
    { id: second, name: 'Second' },
  ]);
  expect(await db.getFirstAsync('SELECT value FROM settings')).toEqual({ value: 'light' });
});
