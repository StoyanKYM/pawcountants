import type { SQLiteDatabase } from 'expo-sqlite';

import { countExpenses } from '@/db/backup';
import { getSetting, insertSetting, saveSetting } from '@/db/settings';
import { inTransaction } from '@/db/transaction';
import { addDays } from '@/lib/dates';

/** Days from one backup to the reminder for the next one. A new user gets as many. */
const DAYS_BETWEEN = 30;
const DAYS_LATER = 7;

/** When the last backup was made, and whether it is time for a new one. */
export async function getBackupState(db: SQLiteDatabase, today: string) {
  const last = await getSetting(db, 'lastBackup');
  const next = await getSetting(db, 'nextBackupReminder');
  const latest = addDays(today, DAYS_BETWEEN);

  if (next === null) {
    await saveSetting(db, 'nextBackupReminder', latest);
    return { last, isDue: false };
  }

  // A reminder that is too far away was saved while the phone had a wrong date.
  const isTime = next <= today || next > latest;
  return { last, isDue: isTime && (await countExpenses(db)) > 0 };
}

/** The user said that the backup is in a safe place. */
export function confirmBackup(db: SQLiteDatabase, today: string) {
  return inTransaction(db, async () => {
    await insertSetting(db, 'lastBackup', today);
    await insertSetting(db, 'nextBackupReminder', addDays(today, DAYS_BETWEEN));
  });
}

/** The user does not want a backup now. */
export const postponeBackup = (db: SQLiteDatabase, today: string) =>
  saveSetting(db, 'nextBackupReminder', addDays(today, DAYS_LATER));
