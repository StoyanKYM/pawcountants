import { getConfig } from 'expo/config';
import Constants from 'expo-constants';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { strings } from '@/i18n';
import { formatMonthName, toDateText, toMonthText } from '@/lib/dates';

const emptyMonth = strings.home.first(formatMonthName(toMonthText(toDateText(new Date()))));

const tabs = [
  { title: strings.scan.title, text: strings.scan.heading },
  { title: strings.reports.title, text: strings.reports.month },
  { title: strings.settings.title, text: strings.categories.hint },
  { title: strings.home.title, text: emptyMonth },
];

test('opens on the Home screen', async () => {
  await renderRouter('./src/app');

  expect(await screen.findByText(emptyMonth)).toBeVisible();
});

test.each(tabs)('the $title tab opens its screen', async ({ title, text }) => {
  await renderRouter('./src/app');

  await fireEvent.press(await screen.findByRole('tab', { name: title }));

  expect(await screen.findByText(text)).toBeVisible();
});

// Any web page can open such a link, because the app has an address of its own.
test.each(['/no-such-screen/1?a=b', '/_sitemap'])('the link %s opens Home', async (initialUrl) => {
  // The settings from app.json, as they go into the Android app.
  const { extra } = getConfig(process.cwd(), { isPublicConfig: true }).exp;
  Object.assign(Constants.expoConfig!, { extra });
  await renderRouter('./src/app', { initialUrl });

  expect(await screen.findByText(emptyMonth)).toBeVisible();
  expect(screen.getAllByRole('tab')).toHaveLength(tabs.length);
});
