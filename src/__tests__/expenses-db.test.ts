import type { SQLiteDatabase } from 'expo-sqlite';

import { deleteCategory, getCategories, type Category } from '@/db/categories';
import { prepareDatabase } from '@/db/database';
import {
  addExpense,
  deleteExpense,
  getLastCategoryId,
  getMonthExpenses,
  getReceiptExpense,
  updateExpense,
} from '@/db/expenses';
import { addRecurring } from '@/db/recurring';
import { getSetting, saveSetting } from '@/db/settings';

const { openTestDatabase } = jest.requireMock('expo-sqlite');

let db: SQLiteDatabase;
let categories: Category[];

const save = (date: string, description: string, categoryId = categories[0].id) =>
  addExpense(db, { amount: 1250, currency: 'EUR', date, categoryId, description });

beforeEach(async () => {
  db = openTestDatabase();
  await prepareDatabase(db);
  categories = await getCategories(db);
});

test('a saved expense comes back with its category', async () => {
  await save('2026-12-26', "Barber's");

  expect(await getMonthExpenses(db, '2026-12')).toEqual([
    {
      id: 1,
      amount: 1250,
      currency: 'EUR',
      date: '2026-12-26',
      description: "Barber's",
      categoryId: categories[0].id,
      categoryName: categories[0].name,
      categoryColor: categories[0].color,
      isSaving: false,
    },
  ]);
});

test('a month has exactly its own days, newest first', async () => {
  for (const day of ['2026-01-31', '2026-02-01', '2026-02-28', '2026-03-01', '2025-02-10']) {
    await save(day, day);
  }
  await save('2026-02-01', 'added later');

  const inMonth = async (month: string) =>
    (await getMonthExpenses(db, month)).map((expense) => expense.description);
  expect(await inMonth('2026-02')).toEqual(['2026-02-28', 'added later', '2026-02-01']);
  expect(await inMonth('2026-01')).toEqual(['2026-01-31']);
  expect(await inMonth('2026-04')).toEqual([]);
});

test('an expense cannot have a category that does not exist', async () => {
  await expect(save('2026-12-26', '', 999)).rejects.toThrow('FOREIGN KEY');
});

test('a category with expenses is deleted only when they move to another one', async () => {
  const [from, to] = categories;
  await save('2026-12-26', 'Rent');

  await expect(deleteCategory(db, from.id)).rejects.toThrow('FOREIGN KEY');
  expect(await getCategories(db)).toHaveLength(categories.length);

  await deleteCategory(db, from.id, to.id);
  expect((await getMonthExpenses(db, '2026-12'))[0].categoryId).toBe(to.id);
  expect((await getCategories(db))[0]).toEqual({ ...to, expenseCount: 1 });
});

describe.each([1, 2, 3, 4, 5])('a phone with version %i of the database', (version) => {
  beforeEach(async () => {
    db = openTestDatabase();
    await prepareDatabase(db, version);
    await db.execAsync("UPDATE categories SET name = 'Сметки' WHERE id = 1");
    if (version >= 2) {
      await db.execAsync(`
        INSERT INTO expenses (amount, currency, date, category_id, description)
        VALUES (5500, 'EUR', '2026-12-26', 1, 'Barber');
      `);
    }
    if (version >= 3) {
      await saveSetting(db, 'appearance', 'dark');
    }
    await prepareDatabase(db);
  });

  test('keeps everything after the update', async () => {
    const [first, ...others] = await getCategories(db);
    expect(first).toMatchObject({ id: 1, name: 'Сметки', isSaving: false });
    expect(others).toEqual(categories.slice(1));

    const expenses = await getMonthExpenses(db, '2026-12');
    expect(expenses).toHaveLength(version >= 2 ? 1 : 0);
    if (version >= 2) {
      expect(expenses[0]).toMatchObject({ amount: 5500, description: 'Barber' });
    }
    expect(await getSetting(db, 'appearance')).toBe(version >= 3 ? 'dark' : null);
  });

  test('can use everything new', async () => {
    const investments = (await getCategories(db)).find((category) => category.isSaving)!;
    await save('2026-12-27', 'Silver', investments.id);

    expect((await getMonthExpenses(db, '2026-12'))[0]).toMatchObject({
      description: 'Silver',
      isSaving: true,
    });

    const rent = { name: 'Rent', amount: 40000, currency: 'EUR', categoryId: 1 };
    await addRecurring(db, { ...rent, everyMonths: 1, day: 1, nextDate: '2027-01-01' }, '2027-01-01');
    expect(await getMonthExpenses(db, '2027-01')).toHaveLength(1);

    const bread = { ...rent, date: '2027-01-02', description: 'Bread' };
    await addExpense(db, bread, '50123456*1*2027-01-02*10:00:00*400.00');
    expect(await getLastCategoryId(db, '50123456')).toBe(1);
  });
});

test('a setting is remembered, and the last choice wins', async () => {
  await saveSetting(db, 'appearance', 'dark');
  await saveSetting(db, 'appearance', 'light');

  expect(await getSetting(db, 'appearance')).toBe('light');
});

test('a change or a delete touches only that expense', async () => {
  await save('2026-12-01', 'first');
  await save('2026-12-02', 'second');
  await save('2026-12-03', 'third');
  const [third, second, first] = await getMonthExpenses(db, '2026-12');

  await updateExpense(db, second.id, {
    amount: 999,
    currency: 'BGN',
    date: '2026-12-31',
    categoryId: categories[1].id,
    description: '',
  });
  await deleteExpense(db, first.id);

  expect(await getMonthExpenses(db, '2026-12')).toEqual([
    {
      id: second.id,
      amount: 999,
      currency: 'BGN',
      date: '2026-12-31',
      categoryId: categories[1].id,
      description: '',
      categoryName: categories[1].name,
      categoryColor: categories[1].color,
      isSaving: false,
    },
    third,
  ]);
});

describe('an expense from a receipt', () => {
  const first = '50123456*0012345*2026-12-26*18:42:10*12.50';
  const second = '50123456*0012399*2026-12-27*09:15:00*12.50';
  const scan = (receipt: string, categoryId = categories[0].id) =>
    addExpense(
      db,
      { amount: 1250, currency: 'EUR', date: '2026-12-26', categoryId, description: 'Bread' },
      receipt
    );

  test('is found by its receipt, also after a change, but not after a delete', async () => {
    await scan(first);
    const saved = (await getReceiptExpense(db, first))!;
    expect(saved).toEqual((await getMonthExpenses(db, '2026-12'))[0]);
    expect(await getReceiptExpense(db, second)).toBeNull();

    await updateExpense(db, saved.id, { ...saved, amount: 999, categoryId: categories[1].id });
    expect(await getReceiptExpense(db, first)).toMatchObject({ id: saved.id, amount: 999 });

    await deleteExpense(db, saved.id);
    expect(await getReceiptExpense(db, first)).toBeNull();
  });

  test('cannot be saved twice, even if the check before it was skipped', async () => {
    await scan(first);
    await expect(scan(first)).rejects.toThrow('UNIQUE');
    expect(await getMonthExpenses(db, '2026-12')).toHaveLength(1);
  });

  test('gives its cash register a category, and the last one counts', async () => {
    expect(await getLastCategoryId(db, '50123456')).toBeNull();
    await scan(first, categories[1].id);
    await scan(second, categories[2].id);

    expect(await getLastCategoryId(db, '50123456')).toBe(categories[2].id);
    // Only the whole number counts, not a part of it.
    expect(await getLastCategoryId(db, '5012345')).toBeNull();
    expect(await getLastCategoryId(db, '0123456')).toBeNull();
  });

  test('gives the category that the user corrected later', async () => {
    await scan(first, categories[1].id);
    const saved = (await getReceiptExpense(db, first))!;
    await updateExpense(db, saved.id, { ...saved, categoryId: categories[3].id });

    expect(await getLastCategoryId(db, '50123456')).toBe(categories[3].id);
  });
});
