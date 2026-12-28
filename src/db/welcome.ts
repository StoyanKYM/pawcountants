import type { SQLiteDatabase } from 'expo-sqlite';

import { getSetting, saveSetting } from '@/db/settings';

/** Whether the user still has to see the welcome screens. */
export async function needsWelcome(db: SQLiteDatabase) {
  return (await getSetting(db, 'welcome')) === null;
}

/** They never come back after this. */
export const finishWelcome = (db: SQLiteDatabase) => saveSetting(db, 'welcome', 'seen');
