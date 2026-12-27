import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import * as ReactNative from 'react-native';

import { Colors } from '@/constants/theme';
import * as settingsDb from '@/db/settings';
import { strings } from '@/i18n';

const text = strings.appearance;

async function openSettings() {
  await renderRouter('./src/app', { initialUrl: '/settings' });
  await screen.findByLabelText(text.dark);
}

const expectTheme = (name: 'light' | 'dark') =>
  expect(screen.getByText(text.title)).toHaveStyle({ color: Colors[name].text });

const setPhone = (scheme: 'light' | 'dark') =>
  jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue(scheme);

afterEach(() => jest.restoreAllMocks());

test.each(['light', 'dark'] as const)('at first it follows a %s phone', async (scheme) => {
  setPhone(scheme);
  await openSettings();

  expect(screen.getByLabelText(text.system)).toBeChecked();
  expectTheme(scheme);
});

test('Dark works on a light phone, and System goes back', async () => {
  setPhone('light');
  const setColorScheme = jest.spyOn(ReactNative.Appearance, 'setColorScheme');
  await openSettings();

  await fireEvent.press(screen.getByLabelText(text.dark));
  expectTheme('dark');
  expect(setColorScheme).toHaveBeenLastCalledWith('dark');

  await fireEvent.press(screen.getByLabelText(text.system));
  expectTheme('light');
  expect(setColorScheme).toHaveBeenLastCalledWith('auto');
});

test('the choice is saved and used on the next start', async () => {
  setPhone('light');
  const saveSetting = jest.spyOn(settingsDb, 'saveSetting');
  await openSettings();
  await fireEvent.press(screen.getByLabelText(text.dark));
  expect(saveSetting).toHaveBeenCalledWith(expect.anything(), 'appearance', 'dark');

  await screen.unmount();
  jest.spyOn(settingsDb, 'getSetting').mockResolvedValue('dark');
  await openSettings();
  expectTheme('dark');
});

test('the app still starts when the choice cannot be read', async () => {
  setPhone('light');
  jest.spyOn(settingsDb, 'getSetting').mockRejectedValue(new Error('broken'));
  await openSettings();

  expectTheme('light');
});
