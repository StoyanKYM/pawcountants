import type { SQLiteDatabase } from 'expo-sqlite';

import { inTransaction } from '@/db/transaction';

/** Every setting the app remembers. Add new names here. */
export type SettingKey =
  | 'appearance'
  | 'language'
  | 'lastBackup'
  | 'lastPayment'
  | 'nextBackupReminder'
  | 'welcome';

/** Gives null when the user has not chosen anything yet. */
export async function getSetting(db: SQLiteDatabase, key: SettingKey) {
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    key
  );
  return row?.value ?? null;
}

/** Only for use inside a transaction. Everywhere else use saveSetting. */
export async function insertSetting(db: SQLiteDatabase, key: SettingKey, value: string) {
  await db.runAsync(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
    key,
    value
  );
}

export function saveSetting(db: SQLiteDatabase, key: SettingKey, value: string) {
  return inTransaction(db, () => insertSetting(db, key, value));
}
