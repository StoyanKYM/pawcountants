import * as expoFileSystem from 'expo-file-system';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { shareAsync } from 'expo-sharing';
import { Alert, Platform } from 'react-native';

import { Colors } from '@/constants/theme';
import * as backupDb from '@/db/backup';
import { languages, setLanguage, strings } from '@/i18n';
import { formatDate } from '@/lib/dates';

import {
  doubleTap,
  goBackOnPhone,
  openTab,
  pickNext,
  press,
  row,
  setClock,
  tapOnly,
  type,
  watchAppState,
} from './helpers';

const text = strings.backup;
const form = strings.expenses;
const [, bills] = strings.categories.defaults;

/** The stand-in from __mocks__/expo-file-system.js. */
const { files, chooseFile } = expoFileSystem as unknown as {
  files: Map<string, string>;
  chooseFile: (uri: string | null) => void;
};
const share = jest.mocked(shareAsync);
const saved = 'file:///cache/Pawcountants-Backup-2026-12-28.json';

let alert: jest.SpyInstance;
let openAgainOn: (date: Date) => Promise<void>;

async function addExpense(description: string, amount: string) {
  await openTab(strings.home.title);
  await press(form.add);
  await type(form.amount, amount);
  await type(form.description, description);
  await fireEvent.press(await screen.findByLabelText(bills));
  await press(strings.save);
  await row(description, `€${amount}`);
}

async function saveBackup() {
  await openTab(strings.settings.title);
  await press(text.save);
  await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
}

/** Starts with one expense, a barber. */
beforeEach(async () => {
  jest.clearAllMocks();
  files.clear();
  chooseFile(null);
  share.mockResolvedValue();
  alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  Object.assign(Platform.constants, { Version: 36 });
  setClock(new Date(2026, 11, 28, 9));
  openAgainOn = watchAppState();
  await renderRouter('./src/app');
  await addExpense('Barber', '55.00');
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('a backup goes to the share menu, with the day in its name', async () => {
  await saveBackup();

  expect(share).toHaveBeenCalledWith(saved, {
    mimeType: 'application/json',
    dialogTitle: 'Pawcountants-Backup-2026-12-28.json',
  });
  expect(backupDb.parseBackup(files.get(saved)!)!.tables.expenses).toMatchObject([
    { description: 'Barber', amount: 5500 },
  ]);
});

test('a restore says what it replaces with what, and every screen shows it', async () => {
  await fireEvent.press(screen.getByRole('tab', { name: strings.settings.title }));
  await fireEvent.press(await screen.findByLabelText(strings.appearance.dark));
  await saveBackup();
  await fireEvent.press(screen.getByLabelText(strings.appearance.light));
  await addExpense('Mistake', '10.00');
  await addExpense('Another', '20.00');

  await openTab(strings.settings.title);
  chooseFile(saved);
  await press(text.restore);
  expect(await screen.findByText(text.question)).toBeVisible();
  expect(screen.getByText(text.found(formatDate('2026-12-28'), 1))).toBeVisible();
  expect(screen.getByText(text.warning(3))).toBeVisible();
  expect(text.warning(3)).toContain('3 expenses');

  await press(text.replace);
  await waitFor(() => expect(alert).toHaveBeenCalledWith(text.restored, text.restoredDetails(1)));
  await openTab(strings.home.title);
  expect(await row('Barber', '€55.00')).toBeVisible();
  expect(screen.getByTestId('spent')).toHaveTextContent('€55.00');
  expect(screen.queryByText('Mistake')).toBeNull();

  await openTab(strings.reports.title);
  await waitFor(() => expect(screen.getByTestId('spent')).toHaveTextContent('€55.00'));
  await openTab(strings.settings.title);
  expect(await screen.findByText(text.title)).toHaveStyle({ color: Colors.dark.text });
  expect(screen.queryByText(text.question)).toBeNull();
});

test('a backup brings its language with it', async () => {
  await saveBackup();
  const backup = JSON.parse(files.get(saved)!);
  backup.tables.settings.push({ key: 'language', value: 'bg' });
  files.set(saved, JSON.stringify(backup));
  chooseFile(saved);
  await press(text.restore);
  await press(text.replace);

  await openTab(languages.bg.home.title);
  expect(await screen.findByText('Декември 2026')).toBeVisible();
  setLanguage('en');
});

test('a payment that came due since the backup is added after the restore', async () => {
  const { recurring } = strings;
  await openTab(strings.settings.title);
  await press(recurring.add);
  await type(recurring.name, 'Rent');
  await type(form.amount, '400');
  pickNext(new Date(2027, 0, 5));
  await fireEvent.press(screen.getByLabelText(`${recurring.nextDate}: ${form.today}`));
  await fireEvent.press(await screen.findByLabelText(bills));
  await press(strings.save);
  await row('Rent', '€400.00');
  await saveBackup();
  await openAgainOn(new Date(2027, 0, 10, 9));

  chooseFile(saved);
  await press(text.restore);
  await press(text.replace);
  await waitFor(() => expect(alert).toHaveBeenCalledWith(text.restored, expect.anything()));
  await openTab(strings.home.title);
  await screen.findByText('January 2027');
  expect(await screen.findAllByLabelText(/^Rent, €400/)).toHaveLength(1);
});

test('without a yes nothing changes', async () => {
  const restore = jest.spyOn(backupDb, 'restoreBackup');
  await saveBackup();
  chooseFile(saved);
  await press(text.restore);
  await screen.findByText(text.question);
  await press(strings.cancel);
  expect(screen.queryByText(text.question)).toBeNull();

  await press(text.restore);
  await screen.findByText(text.question);
  await goBackOnPhone(screen.getByText(text.question));
  expect(screen.queryByText(text.question)).toBeNull();

  alert.mockClear();
  chooseFile(null);
  await press(text.restore);
  expect(screen.queryByText(text.question)).toBeNull();
  expect(restore).not.toHaveBeenCalled();
  expect(alert).not.toHaveBeenCalled();
});

describe('says what is wrong', () => {
  const pick = async (content: string) => {
    await openTab(strings.settings.title);
    files.set('content://drive/1', content);
    chooseFile('content://drive/1');
    await press(text.restore);
    expect(screen.queryByText(text.question)).toBeNull();
  };

  test('with another file', async () => {
    await pick('%PDF-1.4');
    expect(alert).toHaveBeenCalledWith(text.notBackup);
  });

  test('with a file that is much too big, without reading it', async () => {
    const read = jest.spyOn(expoFileSystem.File.prototype, 'text');
    await pick('x'.repeat(50 * 1024 * 1024 + 1));
    expect(read).not.toHaveBeenCalled();
    expect(alert).toHaveBeenCalledWith(text.notBackup);
  });

  test('with a backup from a newer app', async () => {
    const newer = {
      app: 'smart-reports',
      version: 99,
      date: '2030-01-01',
      tables: { categories: [] },
    };
    await pick(JSON.stringify(newer));
    expect(alert).toHaveBeenCalledWith(text.tooNew);
  });

  test('with a file that cannot be read, and the next one still works', async () => {
    await saveBackup();
    chooseFile('content://drive/gone');
    await press(text.restore);
    expect(alert).toHaveBeenCalledWith(text.readFailed);

    chooseFile(saved);
    await press(text.restore);
    expect(await screen.findByText(text.question)).toBeVisible();
  });

  test('when saving or restoring fails, and the expenses stay', async () => {
    await openTab(strings.settings.title);
    share.mockRejectedValueOnce(new Error('no app for it'));
    await press(text.save);
    expect(alert).toHaveBeenCalledWith(text.saveFailed);

    const damaged = JSON.parse(files.get(saved)!);
    damaged.tables.expenses[0].category_id = 99;
    files.set(saved, JSON.stringify(damaged));
    chooseFile(saved);
    await press(text.restore);
    await press(text.replace);
    await waitFor(() => expect(alert).toHaveBeenCalledWith(text.restoreFailed));
    await press(strings.cancel);
    await openTab(strings.home.title);
    expect(await row('Barber', '€55.00')).toBeVisible();
  });
});

test('a double tap saves one backup and restores once, and a restore cannot be left', async () => {
  await openTab(strings.settings.title);
  await doubleTap(text.save);
  await waitFor(() => expect(share).toHaveBeenCalledTimes(1));

  let finish: () => void;
  const restore = jest.spyOn(backupDb, 'restoreBackup').mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      })
  );
  chooseFile(saved);
  await press(text.restore);
  await screen.findByText(text.question);
  await tapOnly(text.replace, 2);
  await goBackOnPhone(screen.getByText(text.question));
  expect(restore).toHaveBeenCalledTimes(1);
  expect(screen.getByText(text.question)).toBeVisible();

  await act(async () => finish());
  await waitFor(() => expect(screen.queryByText(text.question)).toBeNull());
});

test.each([
  [27, 0],
  [28, 1],
])('Android with API %i has %i lines about its own copy', async (version, count) => {
  Object.assign(Platform.constants, { Version: version });
  await openTab(strings.settings.title);

  expect(await screen.findByText(text.save)).toBeVisible();
  expect(screen.queryAllByText(text.auto)).toHaveLength(count);
});
