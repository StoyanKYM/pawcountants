import type { SQLiteDatabase } from 'expo-sqlite';

import {
  countExpenses,
  countInBackup,
  createBackup,
  isTooNew,
  parseBackup,
  restoreBackup,
  type Backup,
} from '@/db/backup';
import {
  addCategory,
  deleteCategory,
  getCategories,
  saveCategoryOrder,
  updateCategory,
} from '@/db/categories';
import { DATABASE_NAME, DATABASE_VERSION, getVersion, prepareDatabase } from '@/db/database';
import { addExpense, getExpenses, getReceiptExpense } from '@/db/expenses';
import { addDueExpenses, addRecurring, getRecurring } from '@/db/recurring';
import { getSetting, saveSetting } from '@/db/settings';
import { finishWelcome, needsWelcome } from '@/db/welcome';

const { openTestDatabase } = jest.requireMock('expo-sqlite');

const DAY = '2026-12-28';
const receipt = '50123456*0012345*2026-12-26*18:42:10*23.40';
const expense = {
  currency: 'EUR',
  date: '2026-12-26',
  categoryId: 1,
  description: '',
  amount: 500,
};
const rent = {
  name: 'Rent',
  amount: 40000,
  currency: 'EUR',
  categoryId: 1,
  everyMonths: 1,
  day: 31,
  nextDate: '2027-01-31',
  paidWith: 'card',
} as const;

async function openPhone(version?: number): Promise<SQLiteDatabase> {
  const db = openTestDatabase();
  await prepareDatabase(db, version);
  return db;
}

/** A phone where every table has something in it. */
async function openUsedPhone() {
  const db = await openPhone();
  await updateCategory(db, 1, { name: 'Сметки \'и\' "наем"', isSaving: false });
  const travel = await addCategory(db, { name: 'Travel', isSaving: true });
  await deleteCategory(db, 3);
  await saveCategoryOrder(db, [travel, 8, 1, 2, 4, 5, 6, 7]);
  const parts = [
    { amount: 1000, categoryId: 5 },
    { amount: 40, categoryId: travel },
  ];
  const billa = { ...expense, amount: 2340, description: 'Billa 💊', paidWith: 'cash' } as const;
  await addExpense(db, { ...billa, parts }, receipt);
  await addExpense(db, expense);
  await addRecurring(db, rent, DAY);
  await addRecurring(db, { ...rent, name: 'Water', amount: null }, DAY);
  await saveSetting(db, 'appearance', 'dark');
  await finishWelcome(db);
  return db;
}

/** Everything the app can show, the way its screens read it. */
const readAll = async (db: SQLiteDatabase) => ({
  categories: await getCategories(db),
  expenses: await getExpenses(db, '2026'),
  recurring: await getRecurring(db),
  appearance: await getSetting(db, 'appearance'),
});

/** To a file and back. */
const throughFile = (backup: Backup) => parseBackup(JSON.stringify(backup))!;

test('a new phone gets everything back, and works as before', async () => {
  const old = await openUsedPhone();
  const backup = throughFile(await createBackup(old, DAY));
  expect(backup).toMatchObject({ version: DATABASE_VERSION, date: DAY });
  expect(countInBackup(backup)).toBe(2);

  const phone = await openPhone();
  await restoreBackup(phone, backup);
  expect(await readAll(phone)).toEqual(await readAll(old));
  expect(await countExpenses(phone)).toBe(2);

  // The receipt is still known, and the payments go on.
  expect(await getReceiptExpense(phone, receipt)).toMatchObject({ amount: 2340 });
  await expect(addExpense(phone, expense, receipt)).rejects.toThrow('UNIQUE');
  await expect(deleteCategory(phone, 1)).rejects.toThrow('FOREIGN KEY');
  await addDueExpenses(phone, '2027-02-28');
  expect(await getExpenses(phone, '2027')).toHaveLength(2);
  expect(await addCategory(phone, { name: 'New', isSaving: false })).toBe(8);
});

test('every table of the database is in the backup, with every column', async () => {
  const { tables } = await createBackup(await openUsedPhone(), DAY);

  expect(Object.keys(tables)).toEqual([
    'categories',
    'expenses',
    'settings',
    'recurring',
    'expense_parts',
  ]);
  expect(tables.expenses[0]).toEqual({
    id: 1,
    amount: 2340,
    currency: 'EUR',
    date: '2026-12-26',
    category_id: 1,
    description: 'Billa 💊',
    receipt,
    paid_with: 'cash',
  });
});

test('what was in the app before is gone, and nothing is mixed', async () => {
  const backup = throughFile(await createBackup(await openPhone(), DAY));
  const phone = await openUsedPhone();
  await restoreBackup(phone, backup);

  expect(await readAll(phone)).toEqual(await readAll(await openPhone()));
});

test('the most and the least that the app itself saves can be restored', async () => {
  const old = await openPhone();
  const most = { ...expense, amount: 999999999, date: '2100-12-31' };
  await addExpense(old, most);
  await addExpense(old, { ...most, amount: 1, date: '1899-12-31' });
  await addRecurring(old, { ...rent, amount: 999999999, nextDate: '2100-12-31' }, DAY);
  const phone = await openPhone();
  await restoreBackup(phone, throughFile(await createBackup(old, DAY)));

  expect(await countExpenses(phone)).toBe(2);
});

test('the same backup can be restored again', async () => {
  const phone = await openUsedPhone();
  const before = await readAll(phone);
  const backup = throughFile(await createBackup(phone, DAY));
  await restoreBackup(phone, backup);
  await restoreBackup(phone, backup);

  expect(await readAll(phone)).toEqual(before);
  const { settings, ...others } = (await createBackup(phone, DAY)).tables;
  expect({ ...others, settings: settings.filter(({ key }) => key !== 'lastBackup') }).toEqual(
    backup.tables
  );
});

test('the new name of the app does not hide the expenses that are already there', () => {
  expect(DATABASE_NAME).toBe('smart-reports.db');
});

test('a backup from before the welcome screens does not bring them back', async () => {
  jest.mocked(needsWelcome).mockRestore(); // See jest.setup.ts.
  const old = await openPhone();
  await addExpense(old, expense);
  const backup = throughFile(await createBackup(old, DAY));

  const phone = await openPhone();
  expect(await needsWelcome(phone)).toBe(true);
  await restoreBackup(phone, backup);
  expect(await needsWelcome(phone)).toBe(false);
});

test.each([1, 2, 3, 4, 5, 6])('a backup from version %i is updated', async (version) => {
  const old = await openPhone(version);
  await old.execAsync("UPDATE categories SET name = 'Сметки' WHERE id = 1");
  if (version >= 2) {
    await old.execAsync(`
      INSERT INTO expenses (amount, currency, date, category_id, description)
      VALUES (5500, 'EUR', '2026-12-26', 1, 'Barber');
    `);
  }
  const backup = throughFile(await createBackup(old, DAY));
  expect(backup.version).toBe(version);
  expect(countInBackup(backup)).toBe(version >= 2 ? 1 : 0);

  const phone = await openUsedPhone();
  await restoreBackup(phone, backup);
  // The same as when the old phone itself gets the new version of the app.
  await prepareDatabase(old);
  expect(await readAll(phone)).toEqual(await readAll(old));
  expect(await getVersion(phone)).toBe(DATABASE_VERSION);
  await addExpense(phone, { ...expense, parts: [{ amount: 1, categoryId: 2 }] }, receipt);
});

describe('a file that is wrong changes nothing', () => {
  type Tables = Record<string, Record<string, unknown>[]>;
  const wrong: [string, (tables: Tables) => void][] = [
    ['a missing table', (tables) => delete tables.recurring],
    ['a missing column', ({ expenses }) => delete expenses[0].amount],
    ['text in place of an amount', ({ expenses }) => (expenses[0].amount = '12.50')],
    ['half a cent', ({ expenses }) => (expenses[0].amount = 0.5)],
    ['more cents than can be counted', ({ expenses }) => (expenses[0].amount = 1e300)],
    ['a number in place of a name', ({ categories }) => (categories[0].name = 5)],
    ['a row that is not a row', ({ expenses }) => expenses.push(null as never)],
    ['more cents than the sum can hold', ({ expenses }) => (expenses[0].amount = 2 ** 52)],
    ['a category without a name', ({ categories }) => (categories[0].name = '')],
    ['a color that does not exist', ({ categories }) => (categories[0].color = 99)],
    ['a category that is half for savings', ({ categories }) => (categories[0].is_saving = 2)],
    ['a category that is not there', ({ categories }) => categories.splice(0, 1)],
    ['the same receipt twice', ({ expenses }) => (expenses[1].receipt = receipt)],
    ['the same id twice', ({ expenses }) => (expenses[1].id = 1)],
    ['a day that does not exist', ({ expenses }) => (expenses[0].date = '2026-02-30')],
    ['a day before the year 1000', ({ expenses }) => (expenses[0].date = '0150-01-01')],
    ['a currency that does not exist', ({ expenses }) => (expenses[0].currency = '€')],
    ['an amount below zero', ({ expenses }) => (expenses[1].amount = -500)],
    ['parts that are more than the whole', ({ expenses }) => (expenses[0].amount = 1040)],
    ['a part of nothing', (tables) => (tables.expense_parts[0].amount = 0)],
    ['a payment without end', ({ recurring }) => (recurring[0].every_months = 0)],
    ['a payment every 3 months', ({ recurring }) => (recurring[0].every_months = 3)],
    ['a payment on the 32nd', ({ recurring }) => (recurring[0].day = 32)],
    ['a payment on no day', ({ recurring }) => (recurring[0].next_date = 'soon')],
    ['a payment since the year 150', ({ recurring }) => (recurring[0].next_date = '0150-01-31')],
    ['a payment without a name', ({ recurring }) => (recurring[0].name = ' ')],
    ['a payment of zero', ({ recurring }) => (recurring[0].amount = 0)],
    ['an expense paid with a cheque', ({ expenses }) => (expenses[1].paid_with = 'cheque')],
    ['a payment by nothing', ({ recurring }) => (recurring[0].paid_with = '')],
  ];

  test.each(wrong)('%s', async (_, damage) => {
    const backup = throughFile(await createBackup(await openUsedPhone(), DAY));
    damage(backup.tables);
    const phone = await openPhone();
    await addExpense(phone, { ...expense, description: 'Mine' });
    const before = await createBackup(phone, DAY);

    await expect(restoreBackup(phone, backup)).rejects.toThrow();
    expect(await createBackup(phone, DAY)).toEqual(before);
    // The database still works, and still checks the categories.
    await addExpense(phone, expense);
    await expect(addExpense(phone, { ...expense, categoryId: 99 })).rejects.toThrow('FOREIGN KEY');
  });

  test('no categories at all', async () => {
    const backup = throughFile(await createBackup(await openPhone(), DAY));
    backup.tables.categories = [];

    await expect(restoreBackup(await openPhone(), backup)).rejects.toThrow('wrong');
  });

  test('a phone that fails in the middle', async () => {
    const backup = throughFile(await createBackup(await openUsedPhone(), DAY));
    const phone = await openPhone();
    await addExpense(phone, { ...expense, description: 'Mine' });
    const before = await createBackup(phone, DAY);
    const run = phone.runAsync;
    const failing = jest.fn().mockRejectedValue(new Error('disk full'));
    // The defaults of a new phone take six, so this fails while the rows go in.
    for (let good = 0; good < 9; good++) {
      failing.mockImplementationOnce((...args) => run.apply(phone, args as never));
    }
    phone.runAsync = failing;

    await expect(restoreBackup(phone, backup)).rejects.toThrow('disk full');
    phone.runAsync = run;
    expect(await createBackup(phone, DAY)).toEqual(before);
  });
});

test('a change during the backup is either in it as a whole, or not at all', async () => {
  const db = await openPhone();
  const parts = [{ amount: 100, categoryId: 2 }];
  const [backup] = await Promise.all([
    createBackup(db, DAY),
    addExpense(db, { ...expense, parts }),
  ]);
  const later = await createBackup(db, DAY);

  expect(backup.tables).toMatchObject({ expenses: [], expense_parts: [] });
  expect(later.tables.expenses).toHaveLength(1);
  expect(later.tables.expense_parts).toHaveLength(1);
});

describe('a file that the user picks', () => {
  const good = { app: 'smart-reports', version: 7, date: DAY, tables: { categories: [] } };

  test('is a backup', () => {
    expect(parseBackup(JSON.stringify(good))).toEqual(good);
  });

  test.each([
    '',
    'Hello',
    '5',
    'null',
    '[]',
    '{}',
    JSON.stringify(good).slice(0, -3), // The end is missing.
    JSON.stringify({ ...good, app: 'another-app' }),
    JSON.stringify({ ...good, version: '7' }),
    JSON.stringify({ ...good, version: 0 }),
    JSON.stringify({ ...good, version: 1.5 }),
    JSON.stringify({ ...good, date: 'yesterday' }),
    JSON.stringify({ ...good, date: 20261228 }),
    JSON.stringify({ ...good, tables: null }),
    JSON.stringify({ ...good, tables: {} }),
  ])('is not one: %s', (text) => {
    expect(parseBackup(text)).toBeNull();
  });

  test('can be from a newer version of the app', () => {
    expect(isTooNew({ ...good, app: 'smart-reports', version: DATABASE_VERSION })).toBe(false);
    expect(isTooNew({ ...good, app: 'smart-reports', version: DATABASE_VERSION + 1 })).toBe(true);
  });
});
