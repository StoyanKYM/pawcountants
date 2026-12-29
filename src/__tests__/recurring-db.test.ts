import type { SQLiteDatabase } from 'expo-sqlite';

import { deleteCategory, getCategories, type Category } from '@/db/categories';
import { getLastPayment } from '@/db/expenses';
import { prepareDatabase } from '@/db/database';
import * as expensesDb from '@/db/expenses';
import {
  addDueExpenses,
  addRecurring,
  answerReminder,
  deleteRecurring,
  getRecurring,
  getReminders,
  skipReminder,
  updateRecurring,
  type NewRecurring,
} from '@/db/recurring';

const { openTestDatabase } = jest.requireMock('expo-sqlite');

let db: SQLiteDatabase;
let categories: Category[];
let rent: NewRecurring;
let electricity: NewRecurring;

/** The date, name and amount of every expense, oldest first. */
const saved = async () =>
  (
    await db.getAllAsync<{ row: string }>(
      `SELECT date || ' ' || description || ' ' || amount AS row FROM expenses ORDER BY date, id`
    )
  ).map(({ row }) => row);
const nextDates = async () => (await getRecurring(db)).map(({ nextDate }) => nextDate);

beforeEach(async () => {
  db = openTestDatabase();
  await prepareDatabase(db);
  categories = await getCategories(db);
  rent = {
    name: 'Rent',
    amount: 40000,
    currency: 'EUR',
    categoryId: categories[0].id,
    everyMonths: 1,
    day: 5,
    nextDate: '2027-01-05',
    paidWith: 'card',
  };
  electricity = {
    ...rent,
    name: 'Electricity',
    amount: null,
    day: 10,
    nextDate: '2027-01-10',
    paidWith: null,
  };
});

afterEach(() => jest.restoreAllMocks());

test('comes back with its category, the next payment first', async () => {
  await addRecurring(db, electricity, '2026-12-27');
  await addRecurring(db, rent, '2026-12-27');

  const category = { categoryName: categories[0].name, categoryColor: categories[0].color };
  expect(await getRecurring(db)).toEqual([
    { ...rent, ...category, id: 2 },
    { ...electricity, ...category, id: 1 },
  ]);
  expect(await saved()).toEqual([]);
});

test('a fixed payment adds itself on its day, and only once', async () => {
  await addRecurring(db, rent, '2026-12-27');
  await addDueExpenses(db, '2027-01-04');
  expect(await saved()).toEqual([]);

  await addDueExpenses(db, '2027-01-05');
  await addDueExpenses(db, '2027-01-05');
  await addDueExpenses(db, '2027-01-31');
  expect(await saved()).toEqual(['2027-01-05 Rent 40000']);
  expect(await nextDates()).toEqual(['2027-02-05']);
});

test('its expenses are paid in its own way, and are not what the user chose last', async () => {
  await addRecurring(db, rent, '2027-01-05');
  await updateRecurring(db, 1, { ...rent, nextDate: '2027-02-05', paidWith: 'cash' }, '2027-02-05');

  const paid = await db.getAllAsync<{ paid_with: string }>('SELECT paid_with FROM expenses');
  expect(paid.map(({ paid_with }) => paid_with)).toEqual(['card', 'cash']);
  expect(await getLastPayment(db)).toBeNull();
});

test('after months without the app, every payment gets its own date', async () => {
  await addRecurring(db, { ...rent, day: 31, nextDate: '2026-12-31' }, '2026-12-27');
  await addDueExpenses(db, '2027-04-15');

  expect(await saved()).toEqual([
    '2026-12-31 Rent 40000',
    '2027-01-31 Rent 40000',
    '2027-02-28 Rent 40000',
    '2027-03-31 Rent 40000',
  ]);
  expect(await nextDates()).toEqual(['2027-04-30']);
});

test('a payment that is due already is added when it is saved', async () => {
  await addRecurring(db, { ...rent, nextDate: '2026-12-05' }, '2026-12-27');

  expect(await saved()).toEqual(['2026-12-05 Rent 40000']);
  expect(await nextDates()).toEqual(['2027-01-05']);
});

test('a deleted expense does not come back', async () => {
  await addRecurring(db, { ...rent, nextDate: '2026-12-05' }, '2026-12-27');
  await db.execAsync('DELETE FROM expenses');
  await addDueExpenses(db, '2026-12-28');

  expect(await saved()).toEqual([]);
});

test('checks that overlap neither fail nor add anything twice', async () => {
  await addRecurring(db, rent, '2026-12-27');
  await Promise.all([
    addDueExpenses(db, '2027-01-05'),
    deleteCategory(db, categories[1].id),
    addDueExpenses(db, '2027-01-05'),
  ]);

  expect(await saved()).toEqual(['2027-01-05 Rent 40000']);
  expect(await getCategories(db)).toHaveLength(categories.length - 1);
});

test('if one expense cannot be added, none is, and the next try adds them all', async () => {
  await addRecurring(db, rent, '2026-12-27');
  const { insertExpense } = expensesDb;
  jest
    .spyOn(expensesDb, 'insertExpense')
    .mockImplementationOnce(insertExpense)
    .mockRejectedValueOnce(new Error('disk full'));
  await expect(addDueExpenses(db, '2027-02-05')).rejects.toThrow('disk full');
  expect(await saved()).toEqual([]);

  await addDueExpenses(db, '2027-02-05');
  expect(await saved()).toEqual(['2027-01-05 Rent 40000', '2027-02-05 Rent 40000']);
});

test('a changed amount counts only from the next payment', async () => {
  await addRecurring(db, { ...rent, nextDate: '2026-12-05' }, '2026-12-27');
  const [{ id }] = await getRecurring(db);
  await updateRecurring(db, id, { ...rent, amount: 45000 }, '2026-12-27');
  await addDueExpenses(db, '2027-01-05');

  expect(await saved()).toEqual(['2026-12-05 Rent 40000', '2027-01-05 Rent 45000']);
});

test('a payment moved to a day that has passed is added at once', async () => {
  await addRecurring(db, rent, '2026-12-27');
  const [{ id }] = await getRecurring(db);
  await updateRecurring(db, id, { ...rent, day: 20, nextDate: '2026-12-20' }, '2026-12-27');

  expect(await saved()).toEqual(['2026-12-20 Rent 40000']);
  expect(await nextDates()).toEqual(['2027-01-20']);
});

test('after a delete nothing more is added, and the old expenses stay', async () => {
  await addRecurring(db, { ...rent, nextDate: '2026-12-05' }, '2026-12-27');
  const [{ id }] = await getRecurring(db);
  await deleteRecurring(db, id);
  await addDueExpenses(db, '2027-06-05');

  expect(await saved()).toEqual(['2026-12-05 Rent 40000']);
});

describe('a payment that is different every time', () => {
  const answer = (date: string, amount: number) => ({
    amount,
    currency: 'EUR',
    date,
    categoryId: categories[0].id,
    description: 'Electricity',
  });

  test('never adds itself, but reminds from its day on', async () => {
    await addRecurring(db, electricity, '2026-12-27');
    await addDueExpenses(db, '2027-01-10');

    expect(await saved()).toEqual([]);
    expect(await getReminders(db, '2027-01-09')).toEqual([]);
    expect(await getReminders(db, '2027-01-10')).toMatchObject([{ name: 'Electricity' }]);
  });

  test('the answer adds the expense and waits for the next month', async () => {
    await addRecurring(db, electricity, '2026-12-27');
    const [reminder] = await getReminders(db, '2027-01-20');
    // Paid three days later than planned. The next one is still on the 10th.
    await answerReminder(db, reminder, answer('2027-01-13', 1831));

    expect(await saved()).toEqual(['2027-01-13 Electricity 1831']);
    expect(await getReminders(db, '2027-01-20')).toEqual([]);
    expect(await nextDates()).toEqual(['2027-02-10']);
  });

  test('two missed months are asked for one after another', async () => {
    await addRecurring(db, electricity, '2026-12-27');
    const today = '2027-02-20';
    const [january] = await getReminders(db, today);
    await answerReminder(db, january, answer(january.nextDate, 1831));
    const [february] = await getReminders(db, today);
    await answerReminder(db, february, answer(february.nextDate, 2100));

    expect(await saved()).toEqual(['2027-01-10 Electricity 1831', '2027-02-10 Electricity 2100']);
    expect(await getReminders(db, today)).toEqual([]);
  });

  test('a skip adds nothing and leaves out one payment, also with a double tap', async () => {
    await addRecurring(db, electricity, '2026-12-27');
    const [reminder] = await getReminders(db, '2027-01-10');
    await skipReminder(db, reminder);
    await skipReminder(db, reminder);

    expect(await saved()).toEqual([]);
    expect(await nextDates()).toEqual(['2027-02-10']);
  });
});

test('deleting its category moves it to another one', async () => {
  const [from, to] = categories;
  await addRecurring(db, rent, '2026-12-27');
  expect((await getCategories(db))[0]).toMatchObject({ expenseCount: 0, recurringCount: 1 });
  await expect(deleteCategory(db, from.id)).rejects.toThrow('FOREIGN KEY');

  await deleteCategory(db, from.id, to.id);
  expect(await getRecurring(db)).toMatchObject([{ name: 'Rent', categoryId: to.id }]);
  await addDueExpenses(db, '2027-01-05');
  expect((await expensesDb.getExpenses(db, '2027-01'))[0].categoryId).toBe(to.id);
});
