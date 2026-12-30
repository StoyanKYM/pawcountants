import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import * as categoriesDb from '@/db/categories';
import * as expensesDb from '@/db/expenses';
import { strings } from '@/i18n';
import {
  addDays,
  formatDate,
  formatMonthName,
  formatShortDate,
  toDateText,
  toMonthText,
} from '@/lib/dates';

import { doubleTap, openTab, pickNext, press, row, type } from './helpers';

const text = strings.expenses;
const [, bills, fun] = strings.categories.defaults;

const emptyMonth = strings.home.first(formatMonthName(toMonthText(toDateText(new Date()))));

afterEach(() => jest.restoreAllMocks());

beforeEach(async () => {
  await renderRouter('./src/app');
  await press(text.add);
  await screen.findByLabelText(bills);
});

test('adds an expense for today', async () => {
  await type(text.amount, '12,5');
  await type(text.description, ' Barber ');
  await fireEvent.press(screen.getByLabelText(fun));
  await press(strings.save);

  expect(await row('Barber', '€12.50')).toBeVisible();
  const today = toDateText(new Date());
  expect(screen.getByText(`${fun} · ${formatShortDate(today, today)}`)).toBeVisible();
  expect(screen.queryByText(text.addTitle)).toBeNull();
});

test('explains what is missing and keeps the form open', async () => {
  await type(text.amount, '12.345');
  expect(screen.queryByText(text.amountError)).toBeNull(); // Not before the first try.
  expect(screen.queryByText(text.descriptionError)).toBeNull();
  expect(screen.queryByText(text.categoryError)).toBeNull();
  await press(strings.save);

  expect(screen.getByText(text.amountError)).toBeVisible();
  expect(screen.getByText(text.descriptionError)).toBeVisible();
  expect(screen.getByText(text.categoryError)).toBeVisible();

  await type(text.amount, '12.34');
  expect(screen.queryByText(text.amountError)).toBeNull();
  await type(text.description, 'Barber');
  expect(screen.queryByText(text.descriptionError)).toBeNull();
});

test('an expense without a description is not saved, and spaces are not one', async () => {
  const add = jest.spyOn(expensesDb, 'addExpense');
  await type(text.amount, '5');
  await fireEvent.press(screen.getByLabelText(fun));
  await press(strings.save);
  expect(screen.getByText(text.descriptionError)).toBeVisible();

  await type(text.description, '   ');
  await press(strings.save);
  expect(screen.getByText(text.descriptionError)).toBeVisible();
  expect(add).not.toHaveBeenCalled();

  await type(text.description, 'Club');
  await press(strings.save);
  expect(await row('Club', '€5.00')).toBeVisible();
  expect(add).toHaveBeenCalledTimes(1);
});

test('cancel saves nothing', async () => {
  await type(text.amount, '5');
  await press(strings.cancel);

  expect(screen.getByText(emptyMonth)).toBeVisible();
});

test('the date can be changed with the arrows and the calendar', async () => {
  const today = toDateText(new Date());
  await fireEvent.press(screen.getByLabelText(text.previousDay));
  expect(screen.getByText(formatDate(addDays(today, -1)))).toBeVisible();

  pickNext(new Date(2026, 0, 5));
  await fireEvent.press(screen.getByText(formatDate(addDays(today, -1))));
  expect(screen.getByText('Mon, 5 Jan 2026')).toBeVisible();
  await fireEvent.press(screen.getByLabelText(text.nextDay));
  expect(screen.getByText('Tue, 6 Jan 2026')).toBeVisible();
});

test('deleting a used category in Settings moves its expenses', async () => {
  await type(text.amount, '400');
  await type(text.description, 'Rent');
  await fireEvent.press(screen.getByLabelText(bills));
  await press(strings.save);
  await row('Rent', '€400.00');

  await openTab(strings.settings.title);
  await fireEvent.press(await screen.findByLabelText(strings.categories.edit(bills)));
  await press(strings.delete);
  expect(await screen.findByText(strings.categories.moveExpenses(1, 0))).toBeVisible();

  const options = within(screen.getByLabelText(fun).parent!);
  expect(options.queryByLabelText(bills)).toBeNull();
  await press(strings.delete);
  expect(screen.getByText(strings.categories.moveExpenses(1, 0))).toBeVisible();

  await fireEvent.press(screen.getByLabelText(fun));
  await press(strings.delete);
  await waitFor(() => expect(screen.queryByLabelText(strings.categories.edit(bills))).toBeNull());

  await openTab(strings.home.title);
  expect(await row('Rent', '€400.00')).toBeVisible();
  expect(screen.getByLabelText(`${fun}: €400.00`)).toBeVisible();
});

async function fillIn() {
  await type(text.amount, '9.99');
  await type(text.description, 'Cinema');
  await fireEvent.press(screen.getByLabelText(fun));
}

test('a double tap on Save adds the expense once', async () => {
  await fillIn();
  await doubleTap(strings.save);

  await row('Cinema', '€9.99');
  expect(screen.getAllByLabelText(/€9\.99, /)).toHaveLength(1);
});

test('when saving fails, the form keeps what was typed', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest.spyOn(expensesDb, 'addExpense').mockRejectedValueOnce(new Error('disk full'));
  await fillIn();
  await press(strings.save);

  await waitFor(() => expect(alert).toHaveBeenCalledWith(text.saveFailed));
  expect(screen.getByLabelText(text.amount).props.value).toBe('9.99');

  await press(strings.save);
  expect(await row('Cinema', '€9.99')).toBeVisible();
});

test('a saved expense is never reported as not saved', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest.spyOn(expensesDb, 'getExpenses').mockRejectedValueOnce(new Error('busy'));
  await fillIn();
  await press(strings.save);

  await waitFor(() => expect(screen.queryByText(text.addTitle)).toBeNull());
  expect(alert).toHaveBeenCalledWith(strings.loadFailed);
  expect(alert).not.toHaveBeenCalledWith(text.saveFailed);
});

test('a new category added in the form is selected and saved with the expense', async () => {
  await type(text.amount, '30');
  await type(text.description, 'Train');
  await fireEvent.press(screen.getByLabelText(strings.categories.addTitle));
  await type(strings.categories.nameLabel, 'Пътувания');
  // The dialog lies over the form, so its Save is the last one.
  await fireEvent.press(screen.getAllByText(strings.save).at(-1)!);

  await waitFor(() => expect(screen.getByLabelText('Пътувания')).toBeChecked());
  expect(screen.getByLabelText(text.amount).props.value).toBe('30');

  await press(strings.save);
  expect(await row('Train', '€30.00')).toBeVisible();
  expect(screen.getByLabelText('Пътувания: €30.00')).toBeVisible();
});

test('when the new category cannot be saved, the form stays as it was', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest.spyOn(categoriesDb, 'addCategory').mockRejectedValueOnce(new Error('disk full'));
  await fireEvent.press(screen.getByLabelText(fun));
  await fireEvent.press(screen.getByLabelText(strings.categories.addTitle));
  await type(strings.categories.nameLabel, 'Travel');
  await fireEvent.press(screen.getAllByText(strings.save).at(-1)!);

  await waitFor(() => expect(alert).toHaveBeenCalledWith(strings.saveFailed));
  expect(screen.queryByLabelText('Travel')).toBeNull();
  expect(screen.getByLabelText(fun)).toBeChecked();
});

test('the form cannot be left while it is saving', async () => {
  let finish: (value: void) => void;
  jest.spyOn(expensesDb, 'addExpense').mockImplementationOnce(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      })
  );
  await fillIn();
  await press(strings.save);
  await press(strings.cancel);
  expect(screen.getByText(text.addTitle)).toBeVisible();

  await act(async () => finish());
  expect(screen.queryByText(text.addTitle)).toBeNull();
});
