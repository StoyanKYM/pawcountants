import type { SQLiteDatabase } from 'expo-sqlite';

import { deleteCategory, getCategories, type Category } from '@/db/categories';
import { prepareDatabase } from '@/db/database';
import { addExpense, deleteExpense, getRecentExpenses, updateExpense } from '@/db/expenses';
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

  expect(await getRecentExpenses(db, 50)).toEqual([
    {
      id: 1,
      amount: 1250,
      currency: 'EUR',
      date: '2026-12-26',
      description: "Barber's",
      categoryId: categories[0].id,
      categoryName: categories[0].name,
      categoryColor: categories[0].color,
    },
  ]);
});

test('the newest day is first, and the limit is respected', async () => {
  await save('2026-12-01', 'old');
  await save('2026-12-26', 'new');
  await save('2026-12-01', 'old, added later');

  const descriptions = (await getRecentExpenses(db, 2)).map((expense) => expense.description);
  expect(descriptions).toEqual(['new', 'old, added later']);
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
  expect((await getRecentExpenses(db, 50))[0].categoryId).toBe(to.id);
  expect((await getCategories(db))[0]).toEqual({ ...to, expenseCount: 1 });
});

test('a phone with the first version of the database keeps its categories', async () => {
  await db.execAsync(`
    DROP TABLE settings;
    DROP TABLE expenses;
    PRAGMA user_version = 1;
    UPDATE categories SET name = 'Сметки' WHERE id = 1;
  `);
  await prepareDatabase(db);

  expect((await getCategories(db)).map((category) => category.name)).toEqual([
    'Сметки',
    ...categories.slice(1).map((category) => category.name),
  ]);
  await save('2026-12-26', 'works');
});

test('a phone with the second version keeps its expenses', async () => {
  await save('2026-12-26', 'Barber');
  await db.execAsync('DROP TABLE settings; PRAGMA user_version = 2;');
  await prepareDatabase(db);

  expect((await getRecentExpenses(db, 50))[0].description).toBe('Barber');
  expect(await getCategories(db)).toHaveLength(categories.length);
  expect(await getSetting(db, 'appearance')).toBeNull();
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
  const [third, second, first] = await getRecentExpenses(db, 50);

  await updateExpense(db, second.id, {
    amount: 999,
    currency: 'BGN',
    date: '2026-12-31',
    categoryId: categories[1].id,
    description: '',
  });
  await deleteExpense(db, first.id);

  expect(await getRecentExpenses(db, 50)).toEqual([
    {
      id: second.id,
      amount: 999,
      currency: 'BGN',
      date: '2026-12-31',
      categoryId: categories[1].id,
      description: '',
      categoryName: categories[1].name,
      categoryColor: categories[1].color,
    },
    third,
  ]);
});
