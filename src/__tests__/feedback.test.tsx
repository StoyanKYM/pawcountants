import Constants from 'expo-constants';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert, Linking, Platform } from 'react-native';

import { CONTACT_EMAIL, NEW_ISSUE_URL } from '@/constants/links';
import { getLanguage, languageNames, languages, setLanguage, strings, type Language } from '@/i18n';

import { openTab, press } from './helpers';

let openURL: jest.SpyInstance;
let alert: jest.SpyInstance;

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
  alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  Object.assign(Constants.expoConfig!, { version: '1.2.3' });
  Object.assign(Platform.constants, { Release: '16' });
});

afterEach(() => {
  jest.restoreAllMocks();
  setLanguage('en');
});

test.each(['en', 'bg'] as const)(
  'the email shows the versions and nothing more (%s)',
  async (language) => {
    await start(language);
    await press(strings.feedback.email);

    const [[link]] = openURL.mock.calls;
    const url = new URL(link);
    expect(url.protocol + url.pathname).toBe(`mailto:${CONTACT_EMAIL}`);
    expect([...url.searchParams]).toEqual([
      ['subject', languages[language].feedback.subject],
      ['body', '\r\n\r\nPawcountants 1.2.3, Android 16'],
    ]);
    // Every space and letter is encoded. A mail app would show a plus as a plus.
    expect(link).toMatch(/^[\w.:@?=&%-]+$/);
    expect(alert).not.toHaveBeenCalled();
  }
);

test('nothing opens before a tap, and GitHub opens its forms', async () => {
  await start();
  await screen.findByText(strings.feedback.github);
  expect(openURL).not.toHaveBeenCalled();

  await press(strings.feedback.github);
  expect(openURL.mock.calls).toEqual([[NEW_ISSUE_URL]]);
});

test.each([
  ['email', CONTACT_EMAIL],
  ['github', NEW_ISSUE_URL],
] as const)('when nothing can open the %s, it shows where to write', async (button, address) => {
  openURL.mockRejectedValue(new Error('No Activity found to handle Intent'));
  await start();
  await press(strings.feedback[button]);

  await waitFor(() => expect(alert).toHaveBeenCalledWith(strings.openFailed, address));
});
