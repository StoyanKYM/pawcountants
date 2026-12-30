import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import * as expensesDb from '@/db/expenses';
import { strings } from '@/i18n';
import { formatDate, formatMonthName, toDateText, toMonthText } from '@/lib/dates';

import { goBackOnPhone, press, row, type } from './helpers';

const text = strings.expenses;
const [, bills, fun] = strings.categories.defaults;

const valueOf = (label: string) => screen.getByLabelText(label).props.value;

const emptyMonth = strings.home.first(formatMonthName(toMonthText(toDateText(new Date()))));

/** Starts with one saved expense, opened for a change. */
beforeEach(async () => {
  await renderRouter('./src/app');
  await press(text.add);
  await type(text.amount, '55,5');
  await type(text.description, 'Barber');
  await fireEvent.press(await screen.findByLabelText(bills));
  await press(strings.save);
  await press('Barber');
  await screen.findByText(text.editTitle);
});

afterEach(() => jest.restoreAllMocks());

test('the form opens with everything filled in', () => {
  expect(valueOf(text.amount)).toBe('55.50');
  expect(valueOf(text.description)).toBe('Barber');
  expect(screen.getByLabelText(`${text.date}: ${text.today}`)).toBeVisible();
  expect(screen.getByLabelText(bills)).toBeChecked();
  expect(screen.queryByText(text.addTitle)).toBeNull();
});

test('a change replaces the expense', async () => {
  await type(text.amount, '60');
  await type(text.description, 'Cinema');
  await fireEvent.press(screen.getByLabelText(fun));
  await press(strings.save);

  expect(await row('Cinema', '€60.00')).toBeVisible();
  expect(screen.queryAllByText('€55.50')).toHaveLength(0);
  expect(screen.queryByText('Barber')).toBeNull();
});

test('cancel changes nothing', async () => {
  await type(text.amount, '60');
  await press(strings.cancel);
  expect(await row('Barber', '€55.50')).toBeVisible();

  await press('Barber');
  expect(valueOf(text.amount)).toBe('55.50');
});

test('a wrong amount is not saved', async () => {
  await type(text.amount, '');
  await press(strings.save);

  expect(screen.getByText(text.amountError)).toBeVisible();
});

test('a description cannot be taken away', async () => {
  await type(text.description, '  ');
  await press(strings.save);
  expect(screen.getByText(text.descriptionError)).toBeVisible();
  expect(screen.getByText(text.editTitle)).toBeVisible();

  await press(strings.cancel);
  expect(await row('Barber', '€55.50')).toBeVisible();
});

test('delete asks first, and only then deletes', async () => {
  await press(text.deleteThis);
  expect(screen.getByText(text.deleteTitle('Barber'))).toBeVisible();
  const today = formatDate(toDateText(new Date()));
  expect(screen.getByText(text.deleteWarning('€55.50', today))).toBeVisible();

  // The question lies over the form, so its Cancel is the last one.
  await fireEvent.press(screen.getAllByText(strings.cancel).at(-1)!);
  expect(screen.queryByText(text.deleteTitle('Barber'))).toBeNull();
  expect(screen.getByText(text.editTitle)).toBeVisible();

  await press(text.deleteThis);
  await press(strings.delete);
  expect(await screen.findByText(emptyMonth)).toBeVisible();
  expect(screen.queryByText(text.editTitle)).toBeNull();
});

test('the back button of the phone closes one window at a time', async () => {
  await press(text.deleteThis);
  await goBackOnPhone();
  expect(screen.queryByText(text.deleteTitle('Barber'))).toBeNull();
  expect(screen.getByText(text.editTitle)).toBeVisible();

  await goBackOnPhone();
  expect(screen.queryByText(text.editTitle)).toBeNull();
  expect(await row('Barber', '€55.50')).toBeVisible();
});

test('when deleting fails, the expense stays and can be deleted again', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest.spyOn(expensesDb, 'deleteExpense').mockRejectedValueOnce(new Error('busy'));
  await press(text.deleteThis);
  await press(strings.delete);

  await waitFor(() => expect(alert).toHaveBeenCalledWith(text.deleteFailed));
  expect(valueOf(text.amount)).toBe('55.50');

  await press(text.deleteThis);
  await press(strings.delete);
  expect(await screen.findByText(emptyMonth)).toBeVisible();
});

test('a new expense has nothing to delete', async () => {
  await press(strings.cancel);
  await act(async () => {});
  await press(text.add);

  expect(screen.queryByText(text.deleteThis)).toBeNull();
  expect(valueOf(text.amount)).toBe('');
});
