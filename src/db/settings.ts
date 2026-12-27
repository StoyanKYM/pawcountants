import type { SQLiteDatabase } from 'expo-sqlite';

/** Every setting the app remembers. Add new names here. */
type SettingKey = 'appearance';

/** Gives null when the user has not chosen anything yet. */
export async function getSetting(db: SQLiteDatabase, key: SettingKey) {
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    key
  );
  return row?.value ?? null;
}

export async function saveSetting(db: SQLiteDatabase, key: SettingKey, value: string) {
  await db.runAsync(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
    key,
    value
  );
}
