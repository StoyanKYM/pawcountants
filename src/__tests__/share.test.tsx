import * as expoFileSystem from 'expo-file-system';
import { printToFileAsync, type FilePrintResult } from 'expo-print';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { shareAsync } from 'expo-sharing';
import { strFromU8, strToU8, unzipSync } from 'fflate';
import { Alert } from 'react-native';

import { strings } from '@/i18n';
import { deleteOldFiles } from '@/lib/share';

import { doubleTap, openTab, press, setClock, tapOnly, type, watchAppState } from './helpers';

const text = strings.share;
const form = strings.expenses;
const [, bills] = strings.categories.defaults;

/** The stand-in from __mocks__/expo-file-system.js. */
const { files, times } = expoFileSystem as unknown as {
  files: Map<string, Uint8Array>;
  times: Map<string, number>;
};
/** The phone makes its PDF here, under a random name. */
const printed = 'file:///cache/Print/0f8fad5b.pdf';
const print = jest.mocked(printToFileAsync);
const share = jest.mocked(shareAsync);

let openAgainOn: (date: Date) => Promise<void>;

beforeEach(async () => {
  jest.clearAllMocks();
  files.clear();
  print.mockImplementation(async () => {
    files.set(printed, strToU8('%PDF'));
    return { uri: printed, numberOfPages: 1, base64: btoa('%PDF') };
  });
  share.mockResolvedValue();
  setClock(new Date(2026, 11, 27, 20));
  openAgainOn = watchAppState();
  await renderRouter('./src/app');
  await press(form.add);
  await type(form.amount, '400');
  await type(form.description, 'Наем');
  await fireEvent.press(await screen.findByLabelText(bills));
  await press(strings.save);
  await screen.findByText('Наем');
  await openTab(strings.reports.title);
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('a month goes to the share menu as a Word file', async () => {
  await press(text.button);
  await press(text.docx);
  await waitFor(() => expect(share).toHaveBeenCalledTimes(1));

  const uri = 'file:///cache/Pawcountants-2026-12.docx';
  expect(share).toHaveBeenCalledWith(uri, {
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    dialogTitle: 'Pawcountants-2026-12.docx',
  });
  const xml = strFromU8(unzipSync(files.get(uri)!)['word/document.xml']);
  expect(xml).toContain('Expenses December 2026');
  expect(xml).toContain('Наем - 400.00 (27 Dec)');
  expect(screen.queryByText(text.description)).toBeNull();
});

test('a year goes to the share menu as a PDF with a good name', async () => {
  await fireEvent.press(await screen.findByLabelText(strings.reports.year));
  await screen.findByText('Your Year in Review 2026');
  await press(text.button);
  await press(text.pdf);
  await waitFor(() => expect(share).toHaveBeenCalledTimes(1));

  expect(print).toHaveBeenCalledWith({
    html: expect.stringContaining('Expenses 2026'),
    base64: true, // Otherwise the phone gives back no content.
    width: 595,
    height: 842,
  });
  const uri = 'file:///cache/Pawcountants-2026.pdf';
  expect(share).toHaveBeenCalledWith(uri, expect.objectContaining({ mimeType: 'application/pdf' }));
  expect(strFromU8(files.get(uri)!)).toBe('%PDF');
  // The one with the random name is gone.
  expect([...files.keys()]).toEqual([uri]);
});

test('a month goes to the share menu as an Excel table', async () => {
  await press(text.button);
  await press(text.xlsx);
  await waitFor(() => expect(share).toHaveBeenCalledTimes(1));

  const uri = 'file:///cache/Pawcountants-2026-12.xlsx';
  expect(share).toHaveBeenCalledWith(uri, {
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    dialogTitle: 'Pawcountants-2026-12.xlsx',
  });
  expect(strFromU8(unzipSync(files.get(uri)!)['xl/worksheets/sheet1.xml'])).toContain('Наем');
});

test('the same report can be shared again', async () => {
  for (let times = 1; times <= 2; times++) {
    await press(text.button);
    await press(text.docx);
    await waitFor(() => expect(share).toHaveBeenCalledTimes(times));
  }
});

test('a double tap makes one file', async () => {
  let finish = () => {};
  share.mockImplementation(() => new Promise<void>((resolve) => (finish = () => resolve())));
  await press(text.button);
  await doubleTap(text.docx);
  expect(await screen.findByText(text.preparing)).toBeVisible();
  await press(text.pdf); // It waits for the first one.

  expect(share).toHaveBeenCalledTimes(1);
  expect(print).not.toHaveBeenCalled();
  await act(async () => finish());
  expect(screen.queryByText(text.preparing)).toBeNull();
});

test('after Cancel the menu does not open, and a new dialog stays open', async () => {
  let finish: (pdf: FilePrintResult) => void;
  print.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      })
  );
  await press(text.button);
  await tapOnly(text.pdf);
  expect(screen.getByText(text.preparing)).toBeVisible();
  await press(strings.cancel);
  await press(text.button);

  await act(async () => finish({ uri: '', numberOfPages: 1, base64: btoa('%PDF') }));
  expect(share).not.toHaveBeenCalled();
  expect(screen.getByText(text.description)).toBeVisible();

  await press(text.docx);
  await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
});

test('a dialog that stays open over the new year shares the report it was opened for', async () => {
  await press(text.button);
  await openAgainOn(new Date(2027, 0, 1, 9));
  await screen.findByText('Your Month in Review January', { includeHiddenElements: true });
  await press(text.docx);

  await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
  expect([...files.keys()]).toEqual(['file:///cache/Pawcountants-2026-12.docx']);
});

test('when it fails, the app says so and it can be tried again', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  print.mockResolvedValueOnce({ uri: '', numberOfPages: 0 });
  await press(text.button);
  await press(text.pdf);
  await waitFor(() => expect(alert).toHaveBeenCalledWith(text.failed));
  expect(share).not.toHaveBeenCalled();

  await press(text.pdf);
  await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
});

test('a month without expenses has nothing to share', async () => {
  await fireEvent.press(await screen.findByLabelText(strings.home.previousMonth));
  await screen.findByText('Your Month in Review November');

  expect(screen.queryByText(text.button)).toBeNull();
});

test('files with expenses do not stay on the phone for ever', () => {
  const kept = 'file:///cache/Pawcountants-2026-12.docx';
  const other = 'file:///cache/image.png';
  const old = [
    'file:///cache/Pawcountants-2026-11.pdf',
    'file:///cache/Pawcountants-Backup-1.json',
  ];
  const day = 24 * 60 * 60 * 1000;
  for (const [uri, age] of [
    [kept, day - 1],
    [other, 9 * day],
    ...old.map((uri) => [uri, day + 1]),
  ]) {
    files.set(uri as string, strToU8('Наем'));
    times.set(uri as string, Date.now() - (age as number));
  }
  files.set(printed, strToU8('%PDF'));
  // The app was closed in the middle of reading a receipt.
  files.set('file:///cache/Camera/7c9e6679.jpg', strToU8('JPEG'));
  files.set('file:///cache/ImageManipulator/1.jpg', strToU8('JPEG'));

  deleteOldFiles();
  expect([...files.keys()]).toEqual([kept, other]);
});

test('a file that cannot be deleted does not stop the app', () => {
  jest.spyOn(expoFileSystem.Paths.cache, 'list').mockImplementation(() => {
    throw new Error('no permission');
  });

  expect(() => deleteOldFiles()).not.toThrow();
});
