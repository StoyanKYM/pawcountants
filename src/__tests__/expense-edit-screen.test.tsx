import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import * as expensesDb from '@/db/expenses';
import { strings } from '@/i18n';
import { formatDate, toDateText } from '@/lib/dates';

const text = strings.expenses;
const [bills, fun] = strings.categories.defaults;

const press = async (label: string) => fireEvent.press(await screen.findByText(label));
const type = (label: string, value: string) =>
  fireEvent.changeText(screen.getByLabelText(label), value);
const valueOf = (label: string) => screen.getByLabelText(label).props.value;

/** Starts with one saved expense, opened for a change. */
beforeEach(async () => {
  await renderRouter('./src/app');
  await press(text.add);
  await type(text.amount, '55,5');
  await type(text.description, 'Barber');
  await fireEvent.press(await screen.findByLabelText(bills));
  await press(text.save);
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
  await type(text.description, '');
  await fireEvent.press(screen.getByLabelText(fun));
  await press(text.save);

  expect(await screen.findByText('€60.00')).toBeVisible();
  expect(screen.getByText(fun)).toBeVisible();
  expect(screen.queryByText('€55.50')).toBeNull();
  expect(screen.queryByText('Barber')).toBeNull();
});

test('cancel changes nothing', async () => {
  await type(text.amount, '60');
  await press(text.cancel);
  expect(screen.getByText('€55.50')).toBeVisible();

  await press('Barber');
  expect(valueOf(text.amount)).toBe('55.50');
});

test('a wrong amount is not saved', async () => {
  await type(text.amount, '');
  await press(text.save);

  expect(screen.getByText(text.amountError)).toBeVisible();
});

test('delete asks first, and only then deletes', async () => {
  await press(text.deleteThis);
  expect(screen.getByText(text.deleteTitle('Barber'))).toBeVisible();
  const today = formatDate(toDateText(new Date()));
  expect(screen.getByText(text.deleteWarning('€55.50', today))).toBeVisible();

  // The question lies over the form, so its Cancel is the last one.
  await fireEvent.press(screen.getAllByText(text.cancel).at(-1)!);
  expect(screen.queryByText(text.deleteTitle('Barber'))).toBeNull();
  expect(screen.getByText(text.editTitle)).toBeVisible();

  await press(text.deleteThis);
  await press(text.delete);
  expect(await screen.findByText(strings.home.empty)).toBeVisible();
  expect(screen.queryByText(text.editTitle)).toBeNull();
});

test('when deleting fails, the expense stays and can be deleted again', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest.spyOn(expensesDb, 'deleteExpense').mockRejectedValueOnce(new Error('busy'));
  await press(text.deleteThis);
  await press(text.delete);

  await waitFor(() => expect(alert).toHaveBeenCalledWith(text.deleteFailed));
  expect(valueOf(text.amount)).toBe('55.50');

  await press(text.deleteThis);
  await press(text.delete);
  expect(await screen.findByText(strings.home.empty)).toBeVisible();
});

test('a new expense has nothing to delete', async () => {
  await press(text.cancel);
  await act(async () => {});
  await press(text.add);

  expect(screen.queryByText(text.deleteThis)).toBeNull();
  expect(valueOf(text.amount)).toBe('');
});
