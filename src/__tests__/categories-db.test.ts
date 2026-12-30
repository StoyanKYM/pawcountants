import type { SQLiteDatabase } from 'expo-sqlite';

import { CategoryColors } from '@/constants/theme';
import {
  addCategory,
  deleteCategory,
  getCategories,
  saveCategoryOrder,
  updateCategory,
} from '@/db/categories';
import { prepareDatabase } from '@/db/database';
import { strings } from '@/i18n';

const { openTestDatabase } = jest.requireMock('expo-sqlite');
const { defaults } = strings.categories;

const travel = { name: 'Travel', isSaving: false };

let db: SQLiteDatabase;
const names = async () => (await getCategories(db)).map((category) => category.name);

beforeEach(async () => {
  db = openTestDatabase();
  await prepareDatabase(db);
});

test('the first start creates the default categories, each with its own color', async () => {
  const categories = await getCategories(db);

  expect(categories.map((category) => category.name)).toEqual(defaults);
  expect(new Set(categories.map((category) => category.color)).size).toBe(defaults.length);
});

test('the next start keeps the changes and adds no defaults again', async () => {
  await addCategory(db, travel);
  await prepareDatabase(db);

  expect(await names()).toEqual([...defaults, 'Travel']);
});

test('a change keeps the id, the color and the place', async () => {
  const before = await getCategories(db);
  await updateCategory(db, before[1].id, { name: "Кафе 'и' вечери", isSaving: true });
  const after = await getCategories(db);

  expect(after[1]).toEqual({ ...before[1], name: "Кафе 'и' вечери", isSaving: true });
});

test('the saved order is used, and a new category goes last', async () => {
  const ids = (await getCategories(db)).map((category) => category.id).reverse();
  await saveCategoryOrder(db, ids);
  await addCategory(db, travel);

  expect(await names()).toEqual([...[...defaults].reverse(), 'Travel']);
});

test('a new category gets the color that the fewest others have', async () => {
  const [first, second] = await getCategories(db);
  await deleteCategory(db, second.id);
  const free = CategoryColors.map((_, color) => color).slice(defaults.length);
  for (const name of ['Travel', ...free.map((color) => `Color ${color}`), 'Sport']) {
    await addCategory(db, { ...travel, name });
  }

  const colors = (await getCategories(db)).map(({ color }) => color).slice(defaults.length - 1);
  // First the one that nobody else has now, then those that nobody ever had. After that all have
  // been used, so it begins again.
  expect(colors).toEqual([second.color, ...free, first.color]);
});

test('a delete removes only that category, and its id is never used again', async () => {
  const last = (await getCategories(db)).at(-1)!;
  await deleteCategory(db, last.id);
  expect(await names()).toEqual(defaults.slice(0, -1));

  await addCategory(db, travel);
  expect((await getCategories(db)).at(-1)!.id).toBeGreaterThan(last.id);
});

test('the last category cannot be deleted', async () => {
  for (const category of await getCategories(db)) {
    await deleteCategory(db, category.id);
  }

  expect(await names()).toHaveLength(1);
});

test('at first no category is for savings, and a new one can be', async () => {
  await addCategory(db, { name: 'Emergency fund', isSaving: true });
  await addCategory(db, travel);

  const savings = (await getCategories(db)).filter((category) => category.isSaving);
  expect(savings.map((category) => category.name)).toEqual(['Emergency fund']);
});
