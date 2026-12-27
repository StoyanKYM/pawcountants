import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import * as database from '@/db/database';
import * as summary from '@/lib/summary';
import { strings } from '@/i18n';

const text = strings.error;

// React also writes every error to the console.
beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => {}));
afterEach(() => jest.restoreAllMocks());

test('when the database cannot be opened, the app says so and can try again', async () => {
  jest.spyOn(database, 'prepareDatabase').mockRejectedValueOnce(new Error('disk full'));
  await renderRouter('./src/app');
  expect(await screen.findByText(text.title)).toBeVisible();
  expect(screen.getByText(text.details('disk full'))).toBeVisible();

  await fireEvent.press(screen.getByText(text.retry));
  expect(await screen.findByText(strings.expenses.add)).toBeVisible();
});

test('an error in a screen does not close the app', async () => {
  const summarize = jest.spyOn(summary, 'summarize').mockImplementation(() => {
    throw new Error('a bug');
  });
  await renderRouter('./src/app');
  expect(await screen.findByText(text.title)).toBeVisible();

  summarize.mockRestore();
  await fireEvent.press(screen.getByText(text.retry));
  expect(await screen.findByText(strings.expenses.add)).toBeVisible();
});
