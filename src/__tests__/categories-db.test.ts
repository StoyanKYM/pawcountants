import type { SQLiteDatabase } from 'expo-sqlite';

import { CategoryColors } from '@/constants/theme';
import {
  addCategory,
  deleteCategory,
  getCategories,
  renameCategory,
  saveCategoryOrder,
} from '@/db/categories';
import { prepareDatabase } from '@/db/database';
import { strings } from '@/i18n';

const { openTestDatabase } = jest.requireMock('expo-sqlite');
const { defaults } = strings.categories;

let db: SQLiteDatabase;
const names = async () => (await getCategories(db)).map((category) => category.name);

beforeEach(async () => {
  db = openTestDatabase();
  await prepareDatabase(db);
});

test('the first start creates the default categories, each with its own color', async () => {
  const categories = await getCategories(db);

  expect(categories.map((category) => category.name)).toEqual(defaults);
  expect(new Set(categories.map((category) => category.color)).size).toBe(CategoryColors.length);
});

test('the next start keeps the changes and adds no defaults again', async () => {
  await addCategory(db, 'Travel');
  await prepareDatabase(db);

  expect(await names()).toEqual([...defaults, 'Travel']);
});

test('a rename changes the name but not the id or the place', async () => {
  const before = await getCategories(db);
  await renameCategory(db, before[1].id, "Кафе 'и' вечери");
  const after = await getCategories(db);

  expect(after[1]).toEqual({ ...before[1], name: "Кафе 'и' вечери" });
});

test('the saved order is used, and a new category goes last', async () => {
  const ids = (await getCategories(db)).map((category) => category.id).reverse();
  await saveCategoryOrder(db, ids);
  await addCategory(db, 'Travel');

  expect(await names()).toEqual([...[...defaults].reverse(), 'Travel']);
});

test('a delete removes only that category, and its id is never used again', async () => {
  const last = (await getCategories(db)).at(-1)!;
  await deleteCategory(db, last.id);
  expect(await names()).toEqual(defaults.slice(0, -1));

  await addCategory(db, 'Travel');
  expect((await getCategories(db)).at(-1)!.id).toBeGreaterThan(last.id);
});

test('the last category cannot be deleted', async () => {
  for (const category of await getCategories(db)) {
    await deleteCategory(db, category.id);
  }

  expect(await names()).toHaveLength(1);
});
