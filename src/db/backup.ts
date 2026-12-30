import type { SQLiteDatabase } from 'expo-sqlite';

import { CategoryColors } from '@/constants/theme';
import { DATABASE_VERSION, getVersion, migrate } from '@/db/database';
import { insertSetting } from '@/db/settings';
import { inTransaction } from '@/db/transaction';
import { isDateText } from '@/lib/dates';
import { payments } from '@/lib/payment';

/**
 * Tells a backup apart from any other JSON file. It is the first name of the app. Never change it, or
 * old backups stop working.
 */
const APP = 'smart-reports';

type Row = Record<string, unknown>;

/** Everything in the database, as it goes into a file. */
export type Backup = {
  app: typeof APP;
  /** The version of the database it was made from. */
  version: number;
  /** The day it was made, for example "2026-12-28". */
  date: string;
  /** The rows of every table, by the name of the table. */
  tables: Record<string, Row[]>;
};

/** Every table, in the order they were created. So the ones that others refer to come first. */
async function getTables(db: SQLiteDatabase) {
  const tables = await db.getAllAsync<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid"
  );
  return tables.map(({ name }) => name);
}

/**
 * Reads all tables. It asks the database which ones there are, so a table that a later version
 * adds is in the backup too. In a transaction, so that no change can come in between.
 */
export function createBackup(db: SQLiteDatabase, date: string) {
  return inTransaction(db, async (): Promise<Backup> => {
    const tables: Backup['tables'] = {};
    for (const table of await getTables(db)) {
      tables[table] = await db.getAllAsync<Row>(`SELECT * FROM ${table} ORDER BY rowid`);
    }
    return { app: APP, version: await getVersion(db), date, tables };
  });
}

/** Understands the text of a file. Gives null when it is not a backup, or not a whole one. */
export function parseBackup(text: string): Backup | null {
  let backup: Partial<Backup> | null;
  try {
    backup = JSON.parse(text);
  } catch {
    return null;
  }

  const isBackup =
    backup?.app === APP &&
    Number.isInteger(backup.version) &&
    backup.version! > 0 &&
    typeof backup.date === 'string' &&
    isDateText(backup.date) &&
    Array.isArray(backup.tables?.categories);
  return isBackup ? (backup as Backup) : null;
}

/** A backup from a later version of the app can hold things that this one does not know. */
export const isTooNew = (backup: Backup) => backup.version > DATABASE_VERSION;

/** How many expenses it has. The first version of the database had no table for them. */
export const countInBackup = (backup: Backup) => backup.tables.expenses?.length ?? 0;

/** How many expenses the app has now. */
export async function countExpenses(db: SQLiteDatabase) {
  const row = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) AS count FROM expenses');
  return row!.count;
}

/**
 * Replaces the rows of a table. The names of the columns come from the database, never from
 * the file.
 */
async function replaceRows(db: SQLiteDatabase, table: string, rows: Row[] | undefined) {
  const columns = await db.getAllAsync<{ name: string; type: string }>(
    'SELECT name, type FROM pragma_table_info(?)',
    table
  );
  // SQLite would accept text as an amount, and every total after that would be wrong.
  const isRight = (value: unknown, type: string) =>
    value === null ||
    (type === 'INTEGER' ? Number.isSafeInteger(value) : typeof value === 'string');
  if (!rows?.every((row) => columns.every(({ name, type }) => isRight(row[name], type)))) {
    throw new Error(`The table ${table} is damaged.`);
  }

  await db.execAsync(`DELETE FROM ${table}`);
  // One command for the whole table. A command for each row would be slow with years of expenses.
  await db.runAsync(
    `INSERT INTO ${table} (${columns.map(({ name }) => name).join(', ')})
     SELECT ${columns.map(({ name }) => `json_extract(value, '$.${name}')`).join(', ')}
     FROM json_each(?)`,
    JSON.stringify(rows)
  );
}

/** Far more cents than the forms accept, and far fewer than a sum in SQLite can hold. */
const MAX_AMOUNT = 1e12;

/**
 * Refuses what the app itself never saves. A file that somebody changed could otherwise stop the
 * app at every start, for example with a payment that repeats every 0 months. Whatever the app
 * does save has to pass, or a user would lose everything together with the old phone.
 */
async function checkValues(db: SQLiteDatabase) {
  const allowedPayments = payments.map((payment) => `'${payment}'`).join(', ');
  const wrong = await db.getFirstAsync(`
    SELECT 0 AS id WHERE NOT EXISTS (SELECT 1 FROM categories)
    UNION ALL
    SELECT id FROM categories
    WHERE trim(name) = ''
      OR color NOT BETWEEN 0 AND ${CategoryColors.length - 1}
      OR is_saving NOT IN (0, 1)
    UNION ALL
    SELECT id FROM expenses
    WHERE date(date) IS NOT date
      OR date < '1000'
      OR amount > ${MAX_AMOUNT}
      OR currency NOT GLOB '[A-Z][A-Z][A-Z]'
      OR amount <= (
        SELECT COALESCE(SUM(amount), 0) FROM expense_parts WHERE expense_id = expenses.id
      )
      OR paid_with NOT IN (${allowedPayments})
    UNION ALL
    SELECT id FROM expense_parts WHERE amount <= 0
    UNION ALL
    SELECT id FROM recurring
    WHERE date(next_date) IS NOT next_date
      OR next_date < '1000'
      OR trim(name) = ''
      OR currency NOT GLOB '[A-Z][A-Z][A-Z]'
      OR amount NOT BETWEEN 1 AND ${MAX_AMOUNT}
      OR every_months NOT IN (1, 12)
      OR day NOT BETWEEN 1 AND 31
      OR paid_with NOT IN (${allowedPayments})
  `);
  if (wrong) {
    throw new Error('Some values in the backup are wrong.');
  }
}

/**
 * Replaces everything in the database with the backup, or changes nothing if any part of it is
 * wrong. It builds the database as it was in the version of the backup, fills it, and then runs
 * the later steps. So an old backup is updated in the same way as an old phone.
 */
export function restoreBackup(db: SQLiteDatabase, backup: Backup) {
  return inTransaction(db, async () => {
    // Backwards, because a table can go only when no other one refers to it.
    for (const table of (await getTables(db)).reverse()) {
      await db.execAsync(`DROP TABLE ${table}`);
    }
    await migrate(db, 0, backup.version);
    for (const table of await getTables(db)) {
      await replaceRows(db, table, backup.tables[table]);
    }
    await migrate(db, backup.version);
    await checkValues(db);

    // The file itself is the last backup now. The next reminder is counted from today, and so is
    // the question for a comment, unless it was answered for ever ('never' in review.ts).
    await insertSetting(db, 'lastBackup', backup.date);
    await db.runAsync(`DELETE FROM settings
       WHERE key = 'nextBackupReminder' OR (key = 'nextReview' AND value <> 'never')`);
    // An older backup does not say this, but whoever restores one knows the app.
    await insertSetting(db, 'welcome', 'seen');
  });
}
