import type { SQLiteDatabase } from 'expo-sqlite';

let last: Promise<unknown> = Promise.resolve();

/**
 * Runs `task` so that all its changes are saved, or none of them. Every change to the database
 * goes through here, one after another in the order of the calls. Otherwise a change could slip
 * into the transaction of another one, and be lost when that one fails.
 *
 * Never call this inside `task`, because it would wait for itself forever.
 */
export function inTransaction<Result>(db: SQLiteDatabase, task: () => Promise<Result>) {
  const run = last.then(async () => {
    let result: Result | undefined;
    await db.withTransactionAsync(async () => {
      result = await task();
    });
    return result as Result;
  });
  last = run.catch(() => {}); // An error goes to the caller, and the next change still runs.
  return run;
}
