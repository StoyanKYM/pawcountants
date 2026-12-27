import type { SQLiteDatabase } from 'expo-sqlite';

let last: Promise<unknown> = Promise.resolve();

/**
 * Runs `task` so that all its changes are saved, or none of them. The app has one
 * connection to the database, which allows one transaction at a time, so they wait in line.
 */
export function inTransaction(db: SQLiteDatabase, task: () => Promise<void>) {
  const result = last.then(() => db.withTransactionAsync(task));
  last = result.catch(() => {}); // An error goes to the caller, and the next one still runs.
  return result;
}
