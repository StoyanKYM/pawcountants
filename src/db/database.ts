import type { SQLiteDatabase } from 'expo-sqlite';

import { inTransaction } from '@/db/transaction';
import { en } from '@/i18n/en';

/** The first name of the app. Never change it, or the app opens an empty database. */
export const DATABASE_NAME = 'smart-reports.db';

/**
 * The steps that build the database, oldest first.
 * To change the tables, add a new step at the end. Never edit a step that has
 * already run on a phone: it will not run there again. For the same reason a step
 * contains its own SQL and calls no functions, which may change later.
 */
const migrations: ((db: SQLiteDatabase) => Promise<void>)[] = [
  async (db) => {
    await db.execAsync(`
      CREATE TABLE categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        color INTEGER NOT NULL,
        position INTEGER NOT NULL
      );
    `);
    for (const [index, name] of en.categories.defaults.entries()) {
      await db.runAsync(
        'INSERT INTO categories (name, color, position) VALUES (?, ?, ?)',
        name,
        index,
        index
      );
    }
  },
  async (db) => {
    await db.execAsync(`
      CREATE TABLE expenses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        amount INTEGER NOT NULL, -- whole cents
        currency TEXT NOT NULL,
        date TEXT NOT NULL, -- YYYY-MM-DD
        category_id INTEGER NOT NULL REFERENCES categories (id),
        description TEXT NOT NULL
      );
      CREATE INDEX expenses_date ON expenses (date);
      CREATE INDEX expenses_category ON expenses (category_id);
    `);
  },
  async (db) => {
    await db.execAsync(`
      CREATE TABLE settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);
  },
  async (db) => {
    await db.execAsync(`
      ALTER TABLE categories ADD COLUMN is_saving INTEGER NOT NULL DEFAULT 0; -- 0 or 1
      UPDATE categories SET is_saving = 1 WHERE name = 'Investments';
    `);
  },
  async (db) => {
    await db.execAsync(`
      CREATE TABLE recurring (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        amount INTEGER, -- whole cents, NULL when it is different every time
        currency TEXT NOT NULL,
        category_id INTEGER NOT NULL REFERENCES categories (id),
        every_months INTEGER NOT NULL, -- 1 or 12
        day INTEGER NOT NULL, -- 1 to 31
        next_date TEXT NOT NULL -- YYYY-MM-DD, the first payment not in expenses yet
      );
    `);
  },
  async (db) => {
    await db.execAsync(`
      ALTER TABLE expenses ADD COLUMN receipt TEXT; -- the text of its QR code, NULL without one
      CREATE UNIQUE INDEX expenses_receipt ON expenses (receipt);
    `);
  },
  async (db) => {
    await db.execAsync(`
      CREATE TABLE expense_parts ( -- what goes to other categories, the rest stays in its own
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        expense_id INTEGER NOT NULL REFERENCES expenses (id) ON DELETE CASCADE,
        category_id INTEGER NOT NULL REFERENCES categories (id),
        amount INTEGER NOT NULL -- whole cents
      );
      CREATE INDEX expense_parts_expense ON expense_parts (expense_id);
      CREATE INDEX expense_parts_category ON expense_parts (category_id);
    `);
  },
  async (db) => {
    await db.execAsync(`
      ALTER TABLE expenses ADD COLUMN paid_with TEXT; -- cash, card, crypto, or NULL if not said
      ALTER TABLE recurring ADD COLUMN paid_with TEXT;
    `);
  },
];

/** The version of the database that this app works with. */
export const DATABASE_VERSION = migrations.length;

/** SQLite remembers in user_version how many steps have run. A new database has 0. */
export async function getVersion(db: SQLiteDatabase) {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  return row!.user_version;
}

/** Runs the steps from version `from` to version `to`. Only for use inside a transaction. */
export async function migrate(db: SQLiteDatabase, from: number, to = DATABASE_VERSION) {
  for (const step of migrations.slice(from, to)) {
    await step(db);
  }
  await db.execAsync(`PRAGMA user_version = ${to}`);
}

/**
 * Runs the steps this phone has not run yet, all of them or none.
 * Only the tests set `target`, to build the database of an older version of the app.
 */
export async function prepareDatabase(db: SQLiteDatabase, target = DATABASE_VERSION) {
  // Makes SQLite refuse an expense whose category does not exist. It is off by default.
  await db.execAsync('PRAGMA foreign_keys = ON');

  const version = await getVersion(db);
  if (version < target) {
    await inTransaction(db, () => migrate(db, version, target));
  }
}
