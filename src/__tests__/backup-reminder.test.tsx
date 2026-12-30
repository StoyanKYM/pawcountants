import type { SQLiteDatabase } from 'expo-sqlite';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { shareAsync } from 'expo-sharing';
import { Alert, type AlertButton } from 'react-native';

import { createBackup, restoreBackup } from '@/db/backup';
import * as reminderDb from '@/db/backup-reminder';
import { prepareDatabase } from '@/db/database';
import { addExpense, deleteExpense } from '@/db/expenses';
import { saveSetting } from '@/db/settings';
import { strings } from '@/i18n';
import { formatDate } from '@/lib/dates';

import { openTab, press, setClock, type, watchAppState } from './helpers';

const { confirmBackup, getBackupState, postponeBackup } = reminderDb;
const { openTestDatabase } = jest.requireMock('expo-sqlite');
const text = strings.backup;

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('when it is time', () => {
  const expense = {
    amount: 500,
    currency: 'EUR',
    date: '2026-12-01',
    categoryId: 1,
    description: '',
  };
  let db: SQLiteDatabase;
  const isDue = async (today: string) => (await getBackupState(db, today)).isDue;

  beforeEach(async () => {
    db = openTestDatabase();
    await prepareDatabase(db);
    await addExpense(db, expense);
    await getBackupState(db, '2026-12-01');
  });

  test('is 30 days after the first day', async () => {
    expect(await isDue('2026-12-30')).toBe(false);
    expect(await isDue('2026-12-31')).toBe(true);
    expect(await isDue('2027-06-01')).toBe(true);
    expect((await getBackupState(db, '2027-06-01')).last).toBeNull();
  });

  test('is never without expenses', async () => {
    await deleteExpense(db, 1);
    expect(await isDue('2027-06-01')).toBe(false);
  });

  test('is 30 days after a backup', async () => {
    await confirmBackup(db, '2026-12-28');
    expect(await getBackupState(db, '2027-01-26')).toEqual({ last: '2026-12-28', isDue: false });
    expect(await getBackupState(db, '2027-01-27')).toEqual({ last: '2026-12-28', isDue: true });
  });

  test('is a week later when the user wants that', async () => {
    await postponeBackup(db, '2027-01-02');
    expect(await isDue('2027-01-08')).toBe(false);
    expect(await isDue('2027-01-09')).toBe(true);
  });

  test('is now when the phone had a wrong date before', async () => {
    await saveSetting(db, 'nextBackupReminder', '2040-01-01');
    expect(await isDue('2026-12-28')).toBe(true);
    await confirmBackup(db, '2026-12-28');
    expect(await isDue('2026-12-28')).toBe(false);
  });

  test('starts again after a restore, and the file is the last backup', async () => {
    const backup = await createBackup(db, '2026-12-05');
    await restoreBackup(db, backup);
    expect(await getBackupState(db, '2027-03-01')).toEqual({ last: '2026-12-05', isDue: false });
    expect(await isDue('2027-03-31')).toBe(true);
  });
});

describe('on Home', () => {
  const share = jest.mocked(shareAsync);
  let alert: jest.SpyInstance;
  let openAgainOn: (date: Date) => Promise<void>;
  const reminder = () => screen.queryByText(text.remindTitle);

  /** Presses a button of the last message. */
  async function answer(label: string) {
    const buttons: AlertButton[] = alert.mock.calls.at(-1)[2];
    await act(async () => buttons.find((button) => button.text === label)!.onPress?.());
  }

  beforeEach(async () => {
    jest.clearAllMocks();
    share.mockResolvedValue();
    alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    setClock(new Date(2026, 11, 28, 9));
    openAgainOn = watchAppState();
    await renderRouter('./src/app');
    await press(strings.expenses.add);
    await type(strings.expenses.amount, '55');
    await type(strings.expenses.description, 'Barber');
    await fireEvent.press(await screen.findByLabelText(strings.categories.defaults[0]));
    await press(strings.save);
    await waitFor(() => expect(screen.getByTestId('spent')).toHaveTextContent('€55.00'));
  });

  test('the reminder goes away only when the backup is in a safe place', async () => {
    expect(reminder()).toBeNull();
    // A new year and a month without expenses, and still a reminder.
    await openAgainOn(new Date(2027, 0, 27, 9));
    expect(await screen.findByText(text.remindTitle)).toBeVisible();

    await press(text.save);
    expect(share).toHaveBeenCalledTimes(1);
    expect(alert).toHaveBeenCalledWith(text.isSaved, text.isSavedDetails, expect.anything());
    await answer(text.no);
    expect(reminder()).toBeVisible();
    await openTab(strings.settings.title);
    expect(await screen.findByText(text.never)).toBeVisible();

    await openTab(strings.home.title);
    await press(text.save);
    await answer(text.yes);
    expect(reminder()).toBeNull();
    await openTab(strings.settings.title);
    expect(await screen.findByText(text.last(formatDate('2027-01-27')))).toBeVisible();
  });

  test('the reminder can wait a week', async () => {
    await openAgainOn(new Date(2027, 0, 27, 9));
    await press(text.later);
    expect(reminder()).toBeNull();

    await openAgainOn(new Date(2027, 1, 2, 9));
    expect(reminder()).toBeNull();
    await openAgainOn(new Date(2027, 1, 3, 9));
    expect(await screen.findByText(text.remindTitle)).toBeVisible();
  });

  test('without an answer of the database there is no reminder and no message', async () => {
    jest.spyOn(reminderDb, 'getBackupState').mockRejectedValue(new Error('busy'));
    await openAgainOn(new Date(2027, 0, 27, 9));
    await openTab(strings.settings.title);
    expect(await screen.findByTestId('lastBackup')).toHaveTextContent(' ');
    expect(alert).not.toHaveBeenCalled();
  });
});
