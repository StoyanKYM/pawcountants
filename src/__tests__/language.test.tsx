import type { SQLiteDatabase } from 'expo-sqlite';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { createBackup, restoreBackup } from '@/db/backup';
import { addCategory, getCategories, updateCategory } from '@/db/categories';
import { prepareDatabase } from '@/db/database';
import * as languageDb from '@/db/language';
import * as settingsDb from '@/db/settings';
import { getLanguage, languages, setLanguage, strings } from '@/i18n';
import { formatDate, formatMonth, formatShortDate } from '@/lib/dates';
import { formatAmount, parseAmount, toAmountText } from '@/lib/money';

import { openTab, press, row, setClock, type } from './helpers';

const { changeLanguage, loadLanguage } = languageDb;
const { openTestDatabase } = jest.requireMock('expo-sqlite');
const { en, bg } = languages;

/** The phone puts a space that does not break before "€". */
const plain = (text: string) => text.replace(/\s/g, ' ');

afterEach(() => {
  setLanguage('en');
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('the texts', () => {
  type Texts = Record<string, unknown>;
  /** Every text of a language with its place, for example "home.title". */
  const list = (texts: Texts, path = ''): [string, unknown][] =>
    Object.entries(texts).flatMap(([key, value]) =>
      typeof value === 'object' && !Array.isArray(value)
        ? list(value as Texts, `${path}${key}.`)
        : [[`${path}${key}`, value] as [string, unknown]]
    );
  /** What a text says. The ones with details get this number for each of them, or its text. */
  function say(text: unknown, example: number) {
    if (typeof text !== 'function') {
      return String(text);
    }
    try {
      return String(text(...Array(text.length).fill(example)));
    } catch {
      return String(text(...Array(text.length).fill(String(example))));
    }
  }

  test('are the same ones in both languages, and in the same order', () => {
    expect(list(bg).map(([place]) => place)).toEqual(list(en).map(([place]) => place));
    for (const [place, text] of list(en)) {
      const other = list(bg).find(([name]) => name === place)![1];
      expect([place, typeof other]).toEqual([place, typeof text]);
      if (Array.isArray(text)) {
        expect([place, (other as []).length]).toEqual([place, text.length]);
      }
    }
  });

  test('are all translated', () => {
    const same = list(en).filter(([place, text]) =>
      [1, 2].every((example) => {
        const other = list(bg).find(([name]) => name === place)![1];
        return say(text, example) === say(other, example);
      })
    );
    // The kinds of files have the same names everywhere.
    expect(same.map(([place]) => place)).toEqual(['share.pdf', 'share.docx', 'share.xlsx']);
  });

  test('in Bulgarian have no Latin letters, except in names', () => {
    const names =
      /Pawcountants|Android|Google LLC|DENSO WAVE INCORPORATED|QR Code|Google Drive|Google Play|Google|GitHub|PDF|Word|Excel|QR|bg-BG/g;
    for (const [place, text] of list(bg)) {
      for (const example of [0, 1, 2]) {
        expect([place, say(text, example).replace(names, '')]).toEqual([
          place,
          expect.not.stringMatching(/[A-Za-z]/),
        ]);
      }
    }
  });

  test('count in good Bulgarian', () => {
    expect(bg.backup.restoredDetails(1)).toContain('1 разход.');
    expect(bg.backup.restoredDetails(21)).toContain('21 разхода.');
    expect(bg.categories.moveExpenses(1, 0)).toContain('1 разход. Избери къде да го');
    expect(bg.categories.moveExpenses(2, 1)).toContain(
      '2 разхода и 1 повтарящ се разход. Избери къде да ги'
    );
    expect(bg.recurring.fixedPlan(1, 'X')).toContain('се добавя 1 разход');
    expect(bg.recurring.fixedPlan(3, 'X')).toContain('се добавят 3 разхода');
    expect(bg.recurring.variesPlan(1, 'X')).toContain('за сумата');
    expect(bg.recurring.variesPlan(2, 'X')).toContain('за 2 суми');
    expect(bg.recurring.fixedPlan(0, 'X')).toBe('Ще се добави автоматично към разходите ти на X.');
    expect(bg.recurring.variesPlan(0, 'X')).toBe('Начало ще те попита за сумата на X.');
  });
});

test('dates and amounts follow the language', () => {
  setLanguage('bg');
  expect(getLanguage()).toBe('bg');
  expect(formatDate('2026-12-26')).toBe('сб, 26 дек 2026');
  expect(formatDate('2027-01-03')).toBe('нд, 3 яну 2027');
  expect(formatShortDate('2026-05-01', '2026-12-26')).toBe('1 май');
  expect(formatMonth('2026-12')).toBe('Декември 2026');
  expect(strings.home.empty(formatMonth('2026-12'))).toBe('Няма разходи за декември 2026.');
  expect(plain(formatAmount(123450, 'EUR'))).toBe('1234,50 €');
  expect(toAmountText(1250)).toBe('12,50');
  expect(parseAmount(toAmountText(1250))).toBe(1250);

  setLanguage('en');
  expect(formatDate('2026-12-26')).toBe('Sat, 26 Dec 2026');
  expect(formatAmount(123450, 'EUR')).toBe('€1,234.50');
  expect(toAmountText(1250)).toBe('12.50');
});

describe('the database', () => {
  let db: SQLiteDatabase;
  const names = async () => (await getCategories(db)).map(({ name }) => name);

  beforeEach(async () => {
    db = openTestDatabase();
    await prepareDatabase(db);
  });

  test('gives the language back on the next start', async () => {
    await changeLanguage(db, 'bg');
    setLanguage('en');
    await loadLanguage(db);
    expect(strings.home.title).toBe(bg.home.title);

    // A backup that somebody changed can hold any text. Every object has a toString.
    for (const unknown of ['xx', 'toString']) {
      setLanguage('bg');
      await settingsDb.saveSetting(db, 'language', unknown);
      await loadLanguage(db);
      expect(strings.home.title).toBe(en.home.title);
      expect(getLanguage()).toBe('en');
    }
  });

  test('renames only the categories that the user has not renamed', async () => {
    await updateCategory(db, 1, { name: 'My flat', isSaving: false });
    await addCategory(db, { name: 'Travel', isSaving: false });
    await changeLanguage(db, 'bg');
    expect(await names()).toEqual(['My flat', ...bg.categories.defaults.slice(1), 'Travel']);

    await changeLanguage(db, 'en');
    expect(await names()).toEqual(['My flat', ...en.categories.defaults.slice(1), 'Travel']);
  });

  test('never makes two categories with the same name', async () => {
    const [, , , , transport] = bg.categories.defaults;
    await addCategory(db, { name: transport, isSaving: false });
    await changeLanguage(db, 'bg');

    expect(await names()).toContain('Transport');
    expect((await names()).filter((name) => name === transport)).toHaveLength(1);
  });

  test('changes nothing when it cannot save', async () => {
    const run = db.runAsync;
    db.runAsync = jest.fn().mockRejectedValue(new Error('disk full'));
    await expect(changeLanguage(db, 'bg')).rejects.toThrow('disk full');
    db.runAsync = run;

    expect(getLanguage()).toBe('en');
    expect(await names()).toEqual(en.categories.defaults);
  });

  test('a new phone always starts with the same categories, whatever the language was', async () => {
    const english = await createBackup(db, '2026-12-28');
    setLanguage('bg');
    const phone = openTestDatabase();
    await prepareDatabase(phone);
    expect(await createBackup(phone, '2026-12-28')).toEqual(english);
    await restoreBackup(phone, english);
    expect((await getCategories(phone))[0].name).toBe(en.categories.defaults[0]);
  });
});

test('the app starts in the saved language', async () => {
  jest
    .spyOn(settingsDb, 'getSetting')
    .mockImplementation(async (_, key) => (key === 'language' ? 'bg' : null));
  await renderRouter('./src/app');

  expect(await screen.findByText(bg.expenses.add)).toBeVisible();
});

describe('the app', () => {
  const choose = async (name: string) => fireEvent.press(await screen.findByLabelText(name));

  beforeEach(async () => {
    setClock(new Date(2026, 11, 28, 9));
    await renderRouter('./src/app');
  });

  test('speaks Bulgarian on every screen, and goes back to English', async () => {
    await press(en.expenses.add);
    await type(en.expenses.amount, '55');
    await type(en.expenses.description, 'Barber');
    await choose(en.categories.defaults[3]);
    await press(en.save);
    await row('Barber', '€55.00');
    await openTab(en.settings.title);
    await choose('Български');

    // Settings stays open, and shows the way back.
    expect(await screen.findByText(bg.language.title)).toBeVisible();
    expect(screen.getByLabelText('Български')).toBeChecked();
    expect(screen.getByLabelText('English')).not.toBeChecked();
    expect(await screen.findByText('Дом и сметки')).toBeVisible();

    await openTab(bg.home.title);
    expect(await screen.findByText('Декември 2026')).toBeVisible();
    expect(plain((await screen.findByTestId('spent')).props.children)).toBe('55,00 €');
    expect(screen.getByText('Абонаменти · 28 дек')).toBeVisible();
    await press('Barber');
    expect(screen.getByLabelText(bg.expenses.amount).props.value).toBe('55,00');
    await press(bg.save);

    await openTab(bg.reports.title);
    expect(await screen.findByText('Месецът ти накратко: декември')).toBeVisible();
    await openTab(bg.scan.title);
    expect(await screen.findByText(bg.scan.hint)).toBeVisible();

    await openTab(bg.settings.title);
    await choose('English');
    expect(await screen.findByText(en.language.title)).toBeVisible();
    await openTab(en.home.title);
    expect(await row('Barber', '€55.00')).toBeVisible();
  });

  test('says when the language cannot be saved, and stays as it was', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    jest.spyOn(languageDb, 'changeLanguage').mockRejectedValueOnce(new Error('disk full'));
    await openTab(en.settings.title);
    await choose('Български');

    await waitFor(() => expect(alert).toHaveBeenCalledWith(en.saveFailed));
    expect(screen.getByLabelText('English')).toBeChecked();
  });
});
