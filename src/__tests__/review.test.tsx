import type { SQLiteDatabase } from 'expo-sqlite';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert, Linking } from 'react-native';

import { REVIEW_URL } from '@/constants/links';
import { createBackup, restoreBackup } from '@/db/backup';
import { confirmBackup, getBackupState, postponeBackup } from '@/db/backup-reminder';
import { prepareDatabase } from '@/db/database';
import { addExpense, deleteExpense } from '@/db/expenses';
import { addRecurring, getReminders, skipReminder } from '@/db/recurring';
import * as reviewDb from '@/db/review';
import { saveSetting } from '@/db/settings';
import { strings } from '@/i18n';
import { hadErrorOn, showError } from '@/lib/errors';

import { openTab, press, setClock, type, watchAppState } from './helpers';

const { finishReview, isReviewDue, postponeReview } = reviewDb;
const { openTestDatabase } = jest.requireMock('expo-sqlite');
const text = strings.review;

afterEach(() => {
  delete process.env.EXPO_PUBLIC_GOOGLE_PLAY;
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('when it is time', () => {
  let db: SQLiteDatabase;
  const isDue = (today: string) => isReviewDue(db, today);
  const expense = {
    amount: 500,
    currency: 'EUR',
    date: '2026-12-01',
    categoryId: 1,
    description: 'Bread',
  };

  /** The reminder for a backup is older than the question, so here it is always answered. */
  const isDueWithBackup = async (today: string) => {
    await confirmBackup(db, today);
    return isDue(today);
  };

  beforeEach(async () => {
    db = openTestDatabase();
    await prepareDatabase(db);
    await addExpense(db, expense);
    // Home asks for both on the first day.
    await getBackupState(db, '2026-12-01');
    expect(await isDue('2026-12-01')).toBe(false);
  });

  test('is 14 days after the first day', async () => {
    expect(await isDue('2026-12-14')).toBe(false);
    expect(await isDue('2026-12-15')).toBe(true);
    expect(await isDue('2026-12-20')).toBe(true);
  });

  test('is three months after every "not now"', async () => {
    await postponeReview(db, '2026-12-15');
    expect(await isDueWithBackup('2027-03-14')).toBe(false);
    expect(await isDueWithBackup('2027-03-15')).toBe(true);

    await postponeReview(db, '2027-03-20');
    expect(await isDueWithBackup('2027-06-19')).toBe(false);
    expect(await isDueWithBackup('2027-06-20')).toBe(true);
  });

  test('is on the last day of a month that is too short', async () => {
    await postponeReview(db, '2026-11-30');
    expect(await isDueWithBackup('2027-02-27')).toBe(false);
    expect(await isDueWithBackup('2027-02-28')).toBe(true);
  });

  test('is never after the user went to Google Play', async () => {
    await finishReview(db);
    for (const today of ['2026-12-15', '2027-03-15', '2036-12-15']) {
      expect(await isDueWithBackup(today)).toBe(false);
    }
  });

  test('is never without expenses', async () => {
    await deleteExpense(db, 1);
    expect(await isDue('2026-12-20')).toBe(false);
  });

  test('is counted again when the phone had a wrong date before', async () => {
    await saveSetting(db, 'nextReview', '2040-01-01');
    expect(await isDue('2026-12-20')).toBe(false);
    expect(await isDue('2027-01-02')).toBe(false);
    expect(await isDueWithBackup('2027-01-03')).toBe(true);
  });

  test('is only when no backup waits', async () => {
    expect(await isDue('2026-12-30')).toBe(true);
    expect(await isDue('2026-12-31')).toBe(false);
    await postponeBackup(db, '2026-12-31');
    expect(await isDue('2026-12-31')).toBe(true);
  });

  test('is only when no payment waits', async () => {
    await addRecurring(
      db,
      {
        name: 'Electricity',
        amount: null,
        currency: 'EUR',
        categoryId: 1,
        everyMonths: 1,
        day: 18,
        nextDate: '2026-12-18',
        paidWith: 'card',
      } as Parameters<typeof addRecurring>[1],
      '2026-12-15'
    );
    expect(await isDue('2026-12-17')).toBe(true);
    expect(await isDue('2026-12-18')).toBe(false);
    const [reminder] = await getReminders(db, '2026-12-18');
    await skipReminder(db, reminder);
    expect(await isDue('2026-12-18')).toBe(true);
  });

  test('is not on the first day of a restored backup', async () => {
    const backup = await createBackup(db, '2026-12-05');
    await restoreBackup(db, backup);
    expect(await isDueWithBackup('2027-05-01')).toBe(false);
    expect(await isDueWithBackup('2027-05-14')).toBe(false);
    expect(await isDueWithBackup('2027-05-15')).toBe(true);
  });

  test('stays never after a restore', async () => {
    await finishReview(db);
    const backup = await createBackup(db, '2026-12-05');
    await restoreBackup(db, backup);
    await isDueWithBackup('2027-05-01');
    expect(await isDueWithBackup('2027-12-01')).toBe(false);
  });
});

describe('on Home', () => {
  let alert: jest.SpyInstance;
  let openURL: jest.SpyInstance;
  let openAgainOn: (date: Date) => Promise<void>;
  const card = () => screen.queryByText(text.title);
  const day = (month: number, date: number, year = 2027) => new Date(year, month - 1, date, 9);

  beforeEach(async () => {
    process.env.EXPO_PUBLIC_GOOGLE_PLAY = '1';
    jest.clearAllMocks();
    alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    setClock(day(1, 1));
    openAgainOn = watchAppState();
    await renderRouter('./src/app');
    await press(strings.expenses.add);
    await type(strings.expenses.amount, '55');
    await type(strings.expenses.description, 'Barber');
    await fireEvent.press(await screen.findByLabelText(strings.categories.defaults[0]));
    await press(strings.save);
    await waitFor(() => expect(screen.getByTestId('spent')).toHaveTextContent('€55.00'));
  });

  test('the card comes after two weeks and opens Google Play only after a tap', async () => {
    expect(card()).toBeNull();
    await openAgainOn(day(1, 14));
    expect(card()).toBeNull();
    await openAgainOn(day(1, 15));
    expect(await screen.findByText(text.title)).toBeVisible();
    expect(openURL).not.toHaveBeenCalled();

    await press(text.open);
    await waitFor(() => expect(card()).toBeNull());
    expect(openURL.mock.calls).toEqual([[REVIEW_URL]]);
    expect(alert).not.toHaveBeenCalled();

    // Never again, also after the backup reminder of that day is answered.
    await openAgainOn(day(5, 20));
    await press(strings.backup.later);
    await openAgainOn(day(5, 21));
    expect(card()).toBeNull();
  });

  test('"not now" hides it for three months', async () => {
    await openAgainOn(day(1, 15));
    await press(text.later);
    await waitFor(() => expect(card()).toBeNull());
    expect(openURL).not.toHaveBeenCalled();

    await openAgainOn(day(4, 10));
    await press(strings.backup.later);
    await openAgainOn(day(4, 14));
    expect(card()).toBeNull();
    await openAgainOn(day(4, 15));
    expect(await screen.findByText(text.title)).toBeVisible();
  });

  test('there is never more than one card', async () => {
    await openAgainOn(day(2, 1));
    expect(await screen.findByText(strings.backup.remindTitle)).toBeVisible();
    expect(card()).toBeNull();

    // The answer to one question does not bring the next one.
    await press(strings.backup.later);
    await waitFor(() => expect(screen.queryByText(strings.backup.remindTitle)).toBeNull());
    expect(card()).toBeNull();
    await openAgainOn(day(2, 2));
    expect(await screen.findByText(text.title)).toBeVisible();
  });

  test('the file on the website never asks, because Google Play would refuse the comment', async () => {
    delete process.env.EXPO_PUBLIC_GOOGLE_PLAY;
    const count = jest.spyOn(reviewDb, 'isReviewDue');
    await openAgainOn(day(1, 15));
    expect(card()).toBeNull();
    // The two weeks start only when Google Play updates the app.
    expect(count).not.toHaveBeenCalled();
    await openTab(strings.settings.title);
    expect(await screen.findByText(strings.feedback.email)).toBeVisible();
    expect(screen.queryByText(strings.feedback.review)).toBeNull();
  });

  test('the button in Settings opens Google Play, and then the card never comes', async () => {
    await openTab(strings.settings.title);
    await press(strings.feedback.review);
    expect(openURL.mock.calls).toEqual([[REVIEW_URL]]);

    await openTab(strings.home.title);
    await openAgainOn(day(1, 15));
    expect(card()).toBeNull();
  });

  test('on the day of an error it waits for the next day', async () => {
    jest.setSystemTime(day(1, 20));
    showError(strings.saveFailed);
    expect(hadErrorOn('2027-01-20')).toBe(true);
    await openAgainOn(day(1, 20));
    expect(card()).toBeNull();

    await openAgainOn(day(1, 21));
    expect(await screen.findByText(text.title)).toBeVisible();
  });

  test('without an answer of the database there is no card and no message', async () => {
    jest.spyOn(reviewDb, 'isReviewDue').mockRejectedValue(new Error('busy'));
    await openAgainOn(day(1, 15));
    expect(card()).toBeNull();
    expect(alert).not.toHaveBeenCalled();
  });

  // The tests share the day of the last error, so this one and the one above have their own days.
  test('when "not now" cannot be saved, the user learns it and the card stays', async () => {
    await openAgainOn(day(1, 17));
    jest.spyOn(reviewDb, 'postponeReview').mockRejectedValue(new Error('busy'));
    await press(text.later);
    await waitFor(() => expect(alert).toHaveBeenCalledWith(strings.saveFailed));
    expect(card()).toBeVisible();
  });
});
