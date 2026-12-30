import type { SQLiteDatabase } from 'expo-sqlite';

import { deleteCategory, getCategories, updateCategory, type Category } from '@/db/categories';
import { DATABASE_VERSION, getVersion, prepareDatabase } from '@/db/database';
import {
  addExpense,
  deleteExpense,
  getAllExpenses,
  getExpenses,
  getLastFromRegister,
  getLastPayment,
  getReceiptExpense,
  updateExpense,
} from '@/db/expenses';
import { addDueExpenses, addRecurring } from '@/db/recurring';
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

  expect(await getExpenses(db, '2026-12')).toEqual([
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
      paidWith: null,
      parts: [],
    },
  ]);
});

test('a month has exactly its own days, newest first', async () => {
  for (const day of ['2026-01-31', '2026-02-01', '2026-02-28', '2026-03-01', '2025-02-10']) {
    await save(day, day);
  }
  await save('2026-02-01', 'added later');

  const inMonth = async (month: string) =>
    (await getExpenses(db, month)).map((expense) => expense.description);
  expect(await inMonth('2026-02')).toEqual(['2026-02-28', 'added later', '2026-02-01']);
  expect(await inMonth('2026-01')).toEqual(['2026-01-31']);
  expect(await inMonth('2026-04')).toEqual([]);
  expect(await inMonth('2025')).toEqual(['2025-02-10']);
  expect(await inMonth('2026')).toHaveLength(5);
});

test('the expenses of all years come newest first too', async () => {
  for (const day of ['2026-02-01', '2027-01-01', '2025-12-31', '2026-02-01']) {
    await save(day, day);
  }

  expect((await getAllExpenses(db)).map(({ id, date }) => `${id}: ${date}`)).toEqual([
    '2: 2027-01-01',
    '4: 2026-02-01',
    '1: 2026-02-01',
    '3: 2025-12-31',
  ]);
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
  expect((await getExpenses(db, '2026-12'))[0].categoryId).toBe(to.id);
  expect((await getCategories(db))[0]).toEqual({ ...to, expenseCount: 1 });
});

describe.each([1, 2, 3, 4, 5, 6])('a phone with version %i of the database', (version) => {
  beforeEach(async () => {
    db = openTestDatabase();
    await prepareDatabase(db, version);
    await db.execAsync(`
      UPDATE categories SET name = 'Сметки' WHERE id = 1;
      INSERT INTO categories (name, color, position) VALUES ('Investments', 7, 9);
    `);
    if (version >= 4) {
      await db.execAsync("UPDATE categories SET is_saving = 1 WHERE name = 'Investments'");
    }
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
    // Early phones had Investments, and it is for savings there without a tap.
    expect(others.pop()).toMatchObject({ name: 'Investments', isSaving: true });
    expect(others).toEqual(categories.slice(1));

    const expenses = await getExpenses(db, '2026-12');
    expect(expenses).toHaveLength(version >= 2 ? 1 : 0);
    if (version >= 2) {
      expect(expenses[0]).toMatchObject({ amount: 5500, description: 'Barber', parts: [] });
    }
    expect(await getSetting(db, 'appearance')).toBe(version >= 3 ? 'dark' : null);
  });

  test('can use everything new', async () => {
    const investments = (await getCategories(db)).find((category) => category.isSaving)!;
    await save('2026-12-27', 'Silver', investments.id);

    expect((await getExpenses(db, '2026-12'))[0]).toMatchObject({
      description: 'Silver',
      isSaving: true,
    });

    const rent = { name: 'Rent', amount: 40000, currency: 'EUR', categoryId: 1 };
    await addRecurring(
      db,
      { ...rent, everyMonths: 1, day: 1, nextDate: '2027-01-01' },
      '2027-01-01'
    );
    expect(await getExpenses(db, '2027-01')).toHaveLength(1);

    const bread = { ...rent, date: '2027-01-02', description: 'Bread' };
    const parts = [{ amount: 100, categoryId: 2 }];
    await addExpense(db, { ...bread, parts }, '50123456*1*2027-01-02*10:00:00*400.00');
    expect((await getExpenses(db, '2027-01'))[0].parts).toMatchObject(parts);
  });
});

test('an older version of the app leaves a newer database as it is', async () => {
  await save('2026-12-26', 'Barber');
  await prepareDatabase(db, 5);

  expect(await getVersion(db)).toBe(DATABASE_VERSION);
  expect(await getExpenses(db, '2026-12')).toHaveLength(1);
});

test('the way of paying is saved, changed and removed with the expense', async () => {
  const cinema = { amount: 900, currency: 'EUR', date: '2026-12-26', description: 'Cinema' };
  const expense = { ...cinema, categoryId: categories[0].id };
  await addExpense(db, { ...expense, paidWith: 'crypto' });
  const paidWith = async () => (await getExpenses(db, '2026-12'))[0].paidWith;
  expect(await paidWith()).toBe('crypto');

  await updateExpense(db, 1, { ...expense, paidWith: 'cash' });
  expect(await paidWith()).toBe('cash');
  await updateExpense(db, 1, expense);
  expect(await paidWith()).toBeNull();
});

test('the last way of paying is remembered, but not from a change of an old expense', async () => {
  const expense = {
    amount: 900,
    currency: 'EUR',
    date: '2026-12-26',
    description: 'Cinema',
    categoryId: categories[0].id,
  };
  expect(await getLastPayment(db)).toBeNull();
  await addExpense(db, { ...expense, paidWith: 'cash' });
  await addExpense(db, expense);
  await updateExpense(db, 1, { ...expense, paidWith: 'crypto' });
  expect(await getLastPayment(db)).toBe('cash');

  // A backup that somebody changed could hold anything.
  await saveSetting(db, 'lastPayment', 'cheque');
  expect(await getLastPayment(db)).toBeNull();
});

test('a phone from before the ways of paying keeps its expenses', async () => {
  const old: SQLiteDatabase = openTestDatabase();
  await prepareDatabase(old, 7);
  await old.runAsync(
    `INSERT INTO expenses (amount, currency, date, category_id, description)
     VALUES (1250, 'EUR', '2026-12-26', 1, 'Barber')`
  );
  await old.runAsync(
    `INSERT INTO recurring (name, amount, currency, category_id, every_months, day, next_date)
     VALUES ('Rent', 40000, 'EUR', 1, 1, 5, '2027-01-05')`
  );

  await prepareDatabase(old);
  await addDueExpenses(old, '2027-01-05');
  const saved = await getExpenses(old, '2027');
  expect([...saved, ...(await getExpenses(old, '2026'))]).toMatchObject([
    { description: 'Rent', amount: 40000, paidWith: null },
    { description: 'Barber', amount: 1250, paidWith: null },
  ]);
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
  const [third, second, first] = await getExpenses(db, '2026-12');

  await updateExpense(db, second.id, {
    amount: 999,
    currency: 'BGN',
    date: '2026-12-31',
    categoryId: categories[1].id,
    description: '',
  });
  await deleteExpense(db, first.id);

  expect(await getExpenses(db, '2026-12')).toEqual([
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
      paidWith: null,
      parts: [],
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
    expect(saved).toEqual((await getExpenses(db, '2026-12'))[0]);
    expect(await getReceiptExpense(db, second)).toBeNull();

    await updateExpense(db, saved.id, { ...saved, amount: 999, categoryId: categories[1].id });
    expect(await getReceiptExpense(db, first)).toMatchObject({ id: saved.id, amount: 999 });

    await deleteExpense(db, saved.id);
    expect(await getReceiptExpense(db, first)).toBeNull();
  });

  test('cannot be saved twice, even if the check before it was skipped', async () => {
    await scan(first);
    await expect(scan(first)).rejects.toThrow('UNIQUE');
    expect(await getExpenses(db, '2026-12')).toHaveLength(1);
  });

  test('gives its cash register a category and a description, and the last ones count', async () => {
    expect(await getLastFromRegister(db, '50123456')).toBeNull();
    await scan(first, categories[1].id);
    await scan(second, categories[2].id);

    const last = { categoryId: categories[2].id, description: 'Bread' };
    expect(await getLastFromRegister(db, '50123456')).toEqual(last);
    // Only the whole number counts, not a part of it.
    expect(await getLastFromRegister(db, '5012345')).toBeNull();
    expect(await getLastFromRegister(db, '0123456')).toBeNull();
  });

  test('gives what the user corrected later', async () => {
    await scan(first, categories[1].id);
    const saved = (await getReceiptExpense(db, first))!;
    const corrected = { categoryId: categories[3].id, description: 'Billa' };
    await updateExpense(db, saved.id, { ...saved, ...corrected });

    expect(await getLastFromRegister(db, '50123456')).toEqual(corrected);
  });
});

describe('a split expense', () => {
  const countParts = async () => (await db.getAllAsync('SELECT id FROM expense_parts')).length;
  const split = (
    parts: { amount: number; categoryId: number }[],
    categoryId = categories[0].id
  ) => ({
    amount: 2340,
    currency: 'EUR',
    date: '2026-12-27',
    categoryId,
    description: 'Billa \'и\' "други"',
    parts,
  });
  const load = async () => (await getExpenses(db, '2026-12'))[0];

  test('comes back with its parts in their order, each with its category', async () => {
    const savings = { ...categories[5], isSaving: true };
    await updateCategory(db, savings.id, savings);
    const parts = [
      { amount: 1000, categoryId: categories[4].id },
      { amount: 250, categoryId: savings.id },
    ];
    await addExpense(db, split(parts));

    expect(await load()).toMatchObject({
      amount: 2340,
      description: 'Billa \'и\' "други"',
      parts: [
        { ...parts[0], categoryName: categories[4].name, isSaving: false },
        { ...parts[1], categoryName: savings.name, categoryColor: savings.color, isSaving: true },
      ],
    });
  });

  test('a change replaces the parts, and a delete removes them', async () => {
    await addExpense(db, split([{ amount: 1000, categoryId: categories[1].id }]));
    await addExpense(db, {
      ...split([{ amount: 1, categoryId: categories[1].id }]),
      date: '2026-11-01',
    });
    const { id } = await load();

    const parts = [{ amount: 700, categoryId: categories[2].id }];
    await updateExpense(db, id, split(parts));
    expect((await load()).parts).toMatchObject(parts);
    expect(await countParts()).toBe(2);

    await updateExpense(db, id, split([]));
    expect((await load()).parts).toEqual([]);
    await deleteExpense(db, (await getExpenses(db, '2026-11'))[0].id);
    expect(await countParts()).toBe(0);
  });

  test('is not saved at all when one of its parts cannot be', async () => {
    await expect(
      addExpense(
        db,
        split([
          { amount: 5, categoryId: categories[1].id },
          { amount: 5, categoryId: 999 },
        ])
      )
    ).rejects.toThrow('FOREIGN KEY');

    expect(await getExpenses(db, '2026-12')).toEqual([]);
    expect(await countParts()).toBe(0);
  });

  test('is refused when nothing would be left for its own category', async () => {
    const tooMuch = split([
      { amount: 2000, categoryId: categories[1].id },
      { amount: 340, categoryId: categories[2].id },
    ]);
    await expect(addExpense(db, tooMuch)).rejects.toThrow('less than the whole amount');
    expect(await getExpenses(db, '2026-12')).toEqual([]);

    const parts = [{ amount: 2339, categoryId: categories[1].id }];
    await addExpense(db, split(parts));
    const { id } = await load();
    await expect(updateExpense(db, id, tooMuch)).rejects.toThrow('less than the whole amount');
    expect((await load()).parts).toMatchObject(parts);
  });

  test('counts once in each category, and its parts move when a category is deleted', async () => {
    const [bills, fun, other, transport] = categories;
    await addExpense(
      db,
      split([
        { amount: 100, categoryId: fun.id },
        { amount: 200, categoryId: fun.id },
        { amount: 300, categoryId: bills.id },
      ])
    );
    const counts = (await getCategories(db)).map(({ expenseCount }) => expenseCount);
    expect(counts.slice(0, 4)).toEqual([1, 1, 0, 0]);

    await expect(deleteCategory(db, fun.id)).rejects.toThrow('FOREIGN KEY');
    await deleteCategory(db, fun.id, transport.id);
    expect((await load()).parts.map(({ categoryId }) => categoryId)).toEqual([
      transport.id,
      transport.id,
      bills.id,
    ]);
    expect(other.expenseCount).toBe(0);
  });
});
