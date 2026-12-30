import type { SQLiteDatabase } from 'expo-sqlite';

import { countExpenses } from '@/db/backup';
import { getBackupState } from '@/db/backup-reminder';
import { getReminders } from '@/db/recurring';
import { getSetting, saveSetting } from '@/db/settings';
import { addDays, addMonths, dateInMonth, toMonthText } from '@/lib/dates';

/** Days from the first day to the first question. */
const DAYS_BEFORE = 14;
const MONTHS_LATER = 3;
/** Stands in place of a date after the user has opened Google Play. */
const NEVER = 'never';

const startCounting = (db: SQLiteDatabase, today: string) =>
  saveSetting(db, 'nextReview', addDays(today, DAYS_BEFORE));

/** The same day three months later, or the last day of a month that is too short. */
const getLater = (today: string) =>
  dateInMonth(addMonths(toMonthText(today), MONTHS_LATER), Number(today.slice(8)));

/** Whether Home may ask for a comment in Google Play. Everything else that waits is first. */
export async function isReviewDue(db: SQLiteDatabase, today: string) {
  const next = await getSetting(db, 'nextReview');
  if (next === NEVER) {
    return false;
  }
  // A day that is too far away was saved while the phone had a wrong date.
  if (next === null || next > getLater(today)) {
    await startCounting(db, today);
    return false;
  }

  return (
    next <= today &&
    (await countExpenses(db)) > 0 &&
    !(await getBackupState(db, today)).isDue &&
    (await getReminders(db, today)).length === 0
  );
}

/** The user does not want to write now. */
export const postponeReview = (db: SQLiteDatabase, today: string) =>
  saveSetting(db, 'nextReview', getLater(today));

/** The user went to Google Play. We cannot see what happened there, and never ask again. */
export const finishReview = (db: SQLiteDatabase) => saveSetting(db, 'nextReview', NEVER);
