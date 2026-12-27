import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { strings } from '@/i18n';
import { formatMonth, toDateText, toMonthText } from '@/lib/dates';

const emptyMonth = strings.home.empty(formatMonth(toMonthText(toDateText(new Date()))));

const tabs = [
  { title: strings.scan.title, text: strings.scan.description },
  { title: strings.reports.title, text: strings.reports.description },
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
