import { hideAsync } from 'expo-splash-screen';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert, BackHandler, Platform } from 'react-native';

import * as settingsDb from '@/db/settings';
import * as welcomeDb from '@/db/welcome';
import { languages, setLanguage, strings } from '@/i18n';
import { formatMonthName, toDateText, toMonthText } from '@/lib/dates';

import { openTab, press } from './helpers';

jest.mock('expo-splash-screen', () => ({
  ...jest.requireActual('expo-splash-screen'),
  hideAsync: jest.fn(async () => {}),
}));

const { openTestDatabase } = jest.requireMock('expo-sqlite');
const { prepareDatabase } = jest.requireActual('@/db/database');
const { en, bg } = languages;
const text = strings.welcome;

const emptyMonth = () => strings.home.first(formatMonthName(toMonthText(toDateText(new Date()))));
const start = () => renderRouter('./src/app');

/** The back button of the phone. The listener that came last is asked first. */
type BackListener = Parameters<typeof BackHandler.addEventListener>[1];
let backListeners: BackListener[];
async function goBack() {
  let isHandled = false;
  await act(async () => {
    isHandled = [...backListeners]
      .reverse()
      .some((listener) => listener({} as Parameters<BackListener>[0]));
  });
  return isHandled;
}

beforeEach(() => {
  // The other tests skip these screens, see jest.setup.ts.
  jest.mocked(welcomeDb.needsWelcome).mockRestore();
  backListeners = [];
  Object.assign(Platform.constants, { Version: 36 });
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_, listener) => {
    backListeners.push(listener);
    return { remove: () => (backListeners = backListeners.filter((other) => other !== listener)) };
  });
});

afterEach(() => {
  setLanguage('en');
  jest.restoreAllMocks();
});

test('a new user reads both screens, and then the app opens', async () => {
  jest.mocked(hideAsync).mockClear();
  await start();

  expect(await screen.findByRole('header', { name: text.hello })).toBeVisible();
  for (const promise of [text.free, text.noAds, text.noAccount, text.private]) {
    expect(screen.getByText(promise)).toBeVisible();
  }
  // Otherwise the picture of the start would stay on top.
  expect(hideAsync).toHaveBeenCalled();
  expect(screen.queryByRole('tab')).toBeNull();

  await press(text.next);
  expect(screen.getByRole('header', { name: text.onlyHere })).toBeVisible();
  expect(screen.getByText(text.onlyHereDetails)).toBeVisible();
  expect(screen.queryByText(text.hello)).toBeNull();

  await press(text.start);
  expect(await screen.findByText(emptyMonth())).toBeVisible();
  expect(screen.queryByText(text.onlyHere)).toBeNull();
});

test.each([
  [27, 0], // Android 8 cannot encrypt the copy, so the app does not allow one.
  [28, 1],
])('Android with API %i promises %i automatic copies', async (version, count) => {
  Object.assign(Platform.constants, { Version: version });
  await start();
  await press(text.next);

  expect(screen.getByText(text.where)).toBeVisible();
  expect(screen.queryAllByText(text.auto)).toHaveLength(count);
});

test('for everybody else the logo goes away as soon as the tabs are ready', async () => {
  jest.spyOn(welcomeDb, 'needsWelcome').mockResolvedValue(false);
  jest.mocked(hideAsync).mockClear();
  await start();

  expect(await screen.findByText(emptyMonth())).toBeVisible();
  expect(hideAsync).toHaveBeenCalled();
});

test('nothing shows until it is clear who the user is', async () => {
  let answer = (_: boolean) => {};
  jest
    .spyOn(welcomeDb, 'needsWelcome')
    .mockReturnValue(new Promise((resolve) => (answer = resolve)));
  await start();
  await waitFor(() => expect(welcomeDb.needsWelcome).toHaveBeenCalled());
  expect(screen.queryByRole('tab')).toBeNull();
  expect(screen.queryByText(text.hello)).toBeNull();

  await act(async () => answer(true));
  expect(screen.getByText(text.hello)).toBeVisible();
});

test('they come only once', async () => {
  const db = openTestDatabase();
  await prepareDatabase(db);
  expect(await welcomeDb.needsWelcome(db)).toBe(true);
  await welcomeDb.finishWelcome(db);
  expect(await welcomeDb.needsWelcome(db)).toBe(false);

  // Also not when all screens start again.
  await start();
  await press(text.next);
  await press(text.start);
  await openTab(strings.settings.title);
  await press('Български');
  expect(await screen.findByText(bg.categories.hint)).toBeVisible();
  expect(screen.queryByText(bg.welcome.hello)).toBeNull();
});

test('the language changes at once, on the same screen', async () => {
  await start();
  await screen.findByText(en.welcome.hello);
  await press('Български');

  expect(await screen.findByRole('header', { name: bg.welcome.hello })).toBeVisible();
  expect(screen.queryByRole('tab')).toBeNull();
  expect(screen.getByRole('radio', { name: 'Български' })).toBeChecked();

  await press(bg.welcome.next);
  await press(bg.welcome.start);
  expect(await screen.findByText(emptyMonth())).toBeVisible();
  expect(emptyMonth()).toContain('Лисицата чака');
});

test('there is a way back to the first screen, also with the button of the phone', async () => {
  await start();
  await press(text.next);
  await press(text.back);
  expect(screen.getByText(text.hello)).toBeVisible();

  await press(text.next);
  expect(await goBack()).toBe(true);
  expect(screen.getByText(text.hello)).toBeVisible();

  // From here it leaves the app, as always.
  expect(await goBack()).toBe(false);
});

test('the button of the phone is free again after them', async () => {
  await start();
  await press(text.next);
  await press(text.start);
  await screen.findByText(emptyMonth());
  expect(await goBack()).toBe(false);
});

test('a problem with the database does not stop the app', async () => {
  jest.spyOn(welcomeDb, 'finishWelcome').mockRejectedValue(new Error('disk full'));
  const alert = jest.spyOn(Alert, 'alert').mockImplementation();
  const first = await start();
  await press(text.next);
  await press(text.start);
  expect(await screen.findByText(emptyMonth())).toBeVisible();
  expect(alert).not.toHaveBeenCalled();
  await first.unmount();

  jest.spyOn(welcomeDb, 'needsWelcome').mockRejectedValue(new Error('disk'));
  await start();
  expect(await screen.findByText(emptyMonth())).toBeVisible();
});

test('says when the language cannot be saved', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation();
  await start();
  await screen.findByText(text.hello);
  jest.spyOn(settingsDb, 'insertSetting').mockRejectedValue(new Error('disk full'));
  await fireEvent.press(screen.getByText('Български'));
  await waitFor(() => expect(alert).toHaveBeenCalledWith(strings.saveFailed));
  expect(screen.getByText(en.welcome.hello)).toBeVisible();
});
