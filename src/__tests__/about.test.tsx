import Constants from 'expo-constants';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert, Linking } from 'react-native';

import licenses from '@/constants/licenses.json';
import { CODE_URL, PRIVACY_URLS } from '@/constants/links';
import { getLanguage, languageNames, languages, setLanguage, strings, type Language } from '@/i18n';

import { dependencies } from '../../package.json';
import { goBackOnPhone, openTab, press } from './helpers';

const { readFileSync } = jest.requireActual<{
  readFileSync: (path: string, encoding: string) => string;
}>('fs');

const text = strings.about;
const oneLine = (value: string) => value.replace(/\s+/g, ' ').trim();

let openURL: jest.SpyInstance;

async function start(language: Language = 'en') {
  await renderRouter('./src/app');
  await openTab(strings.settings.title);
  // The app reads its language from the database, so it is chosen as a user does it.
  await fireEvent.press(screen.getByRole('radio', { name: languageNames[language] }));
  await waitFor(() => expect(getLanguage()).toBe(language));
}

beforeEach(() => {
  jest.clearAllMocks();
  openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue();
  Object.assign(Constants.expoConfig!, { version: '1.2.3' });
});

afterEach(() => {
  jest.restoreAllMocks();
  setLanguage('en');
});

test.each(['en', 'bg'] as const)(
  'shows the version and opens the policy in the same language (%s)',
  async (language) => {
    await start(language);
    expect(await screen.findByText(languages[language].about.title)).toBeVisible();
    expect(screen.getByText(/1\.2\.3/)).toBeVisible();
    expect(screen.getByText(text.trademarks)).toBeVisible();
    expect(openURL).not.toHaveBeenCalled();

    await press(text.privacy);
    await press(text.code);
    expect(openURL.mock.calls).toEqual([[PRIVACY_URLS[language]], [CODE_URL]]);
  }
);

test('without a browser it shows the address', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  openURL.mockRejectedValue(new Error('No Activity found to handle Intent'));
  await start();
  await press(text.privacy);
  expect(alert).toHaveBeenCalledWith(strings.openFailed, PRIVACY_URLS.en);
});

test('a license opens from the list, and goes back one step at a time', async () => {
  await start();
  await press(text.licenses);
  expect(screen.getByText(text.licensesHint)).toBeVisible();

  await press('AndroidX (Jetpack)');
  expect(
    screen.getByText('Apache License Version 2.0, January 2004', { exact: false })
  ).toBeVisible();
  expect(screen.queryByText(text.licensesHint)).toBeNull();

  await press(text.back);
  expect(screen.getByText(text.licensesHint)).toBeVisible();
  await press('Pawcountants');
  await goBackOnPhone(screen.getByText(text.back));
  expect(screen.getByText(text.licensesHint)).toBeVisible();
  await goBackOnPhone(screen.getByText(text.close));
  expect(screen.queryByText(text.licensesHint)).toBeNull();

  await press(text.licenses);
  await fireEvent.press(screen.getByText(text.close));
  expect(screen.queryByText(text.licensesHint)).toBeNull();
});

// These two fail when the list is out of date. `npm run licenses` writes it again.
test('the list has every package of the app', () => {
  const names = licenses.list.map(({ name }) => name);
  const onlyForWeb = ['react-dom', 'react-native-web'];
  expect(names).toEqual(
    expect.arrayContaining(Object.keys(dependencies).filter((name) => !onlyForWeb.includes(name)))
  );
  expect(new Set(names).size).toBe(names.length);
  licenses.list.forEach(({ text }) => expect(licenses.texts[text].length).toBeGreaterThan(100));
});

test('the license of the app itself is complete', () => {
  const own = licenses.texts[licenses.list[0].text];
  expect(licenses.list[0].name).toBe('Pawcountants');
  expect(own.endsWith(oneLine(readFileSync('LICENSE', 'utf8')).slice(-300))).toBe(true);
  expect(oneLine(own)).toContain(oneLine(readFileSync('LICENSE', 'utf8')));

  const additions = readFileSync('LICENSE-ADDITIONS.md', 'utf8').match(/^[^#>\n].*$/gm)!;
  additions
    .map((line) => line.replace(/\*\*|`|\[|\]\([^)]+\)/g, ''))
    .forEach((line) => expect(oneLine(own)).toContain(oneLine(line)));
});
