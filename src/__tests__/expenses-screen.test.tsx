import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import * as categoriesDb from '@/db/categories';
import * as expensesDb from '@/db/expenses';
import { strings } from '@/i18n';
import { addDays, formatDate, formatShortDate, toDateText } from '@/lib/dates';

const text = strings.expenses;
const [bills, fun] = strings.categories.defaults;

const press = async (label: string) => fireEvent.press(await screen.findByText(label));
const type = (label: string, value: string) =>
  fireEvent.changeText(screen.getByLabelText(label), value);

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
  await press(text.save);

  expect(await screen.findByText('€12.50')).toBeVisible();
  expect(screen.getByText('Barber')).toBeVisible();
  expect(screen.getByText(`${fun} · ${formatShortDate(toDateText(new Date()))}`)).toBeVisible();
  expect(screen.queryByText(text.addTitle)).toBeNull();
});

test('explains what is missing and keeps the form open', async () => {
  await type(text.amount, '12.345');
  await press(text.save);

  expect(screen.getByText(text.amountError)).toBeVisible();
  expect(screen.getByText(text.categoryError)).toBeVisible();

  await type(text.amount, '12.34');
  expect(screen.queryByText(text.amountError)).toBeNull();
});

test('cancel saves nothing', async () => {
  await type(text.amount, '5');
  await press(text.cancel);

  expect(screen.getByText(strings.home.empty)).toBeVisible();
});

test('the date can be changed with the arrows and the calendar', async () => {
  const today = toDateText(new Date());
  await fireEvent.press(screen.getByLabelText(text.previousDay));
  expect(screen.getByText(formatDate(addDays(today, -1)))).toBeVisible();

  jest
    .spyOn(DateTimePickerAndroid, 'open')
    .mockImplementation(({ onValueChange }) =>
      onValueChange?.({ nativeEvent: { timestamp: 0, utcOffset: 0 } }, new Date(2026, 0, 5))
    );
  await fireEvent.press(screen.getByText(formatDate(addDays(today, -1))));
  expect(screen.getByText('Mon, 5 Jan 2026')).toBeVisible();
});

test('deleting a used category in Settings moves its expenses', async () => {
  await type(text.amount, '400');
  await fireEvent.press(screen.getByLabelText(bills));
  await press(text.save);
  await screen.findByText('€400.00');

  await fireEvent.press(screen.getByRole('tab', { name: strings.settings.title }));
  await fireEvent.press(await screen.findByLabelText(strings.categories.rename(bills)));
  await press(strings.categories.delete);
  expect(await screen.findByText(strings.categories.moveExpenses(1))).toBeVisible();

  const options = within(screen.getByLabelText(fun).parent!);
  expect(options.queryByLabelText(bills)).toBeNull();
  await press(strings.categories.delete);
  expect(screen.getByText(strings.categories.moveExpenses(1))).toBeVisible();

  await fireEvent.press(screen.getByLabelText(fun));
  await press(strings.categories.delete);
  await waitFor(() =>
    expect(screen.queryByLabelText(strings.categories.rename(bills))).toBeNull()
  );

  await fireEvent.press(screen.getByRole('tab', { name: strings.home.title }));
  expect(await screen.findByText(fun)).toBeVisible();
});

/** Two taps so quick that the screen has no time to change in between. */
async function doubleTap(label: string) {
  let button = screen.getByText(label).parent;
  while (button && !button.props.onClick) {
    button = button.parent;
  }
  const { onClick } = button!.props;
  await act(async () => {
    onClick();
    onClick();
  });
}

async function fillIn() {
  await type(text.amount, '9.99');
  await fireEvent.press(screen.getByLabelText(fun));
}

test('a double tap on Save adds the expense once', async () => {
  await fillIn();
  await doubleTap(text.save);

  expect(await screen.findAllByText('€9.99')).toHaveLength(1);
});

test('when saving fails, the form keeps what was typed', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest.spyOn(expensesDb, 'addExpense').mockRejectedValueOnce(new Error('disk full'));
  await fillIn();
  await press(text.save);

  await waitFor(() => expect(alert).toHaveBeenCalledWith(text.saveFailed));
  expect(screen.getByLabelText(text.amount).props.value).toBe('9.99');

  await press(text.save);
  expect(await screen.findByText('€9.99')).toBeVisible();
});

test('a saved expense is never reported as not saved', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest.spyOn(expensesDb, 'getRecentExpenses').mockRejectedValueOnce(new Error('busy'));
  await fillIn();
  await press(text.save);

  await waitFor(() => expect(screen.queryByText(text.addTitle)).toBeNull());
  expect(alert).toHaveBeenCalledWith(strings.loadFailed);
  expect(alert).not.toHaveBeenCalledWith(text.saveFailed);
});

test('a new category added in the form is selected and saved with the expense', async () => {
  await type(text.amount, '30');
  await fireEvent.press(screen.getByLabelText(strings.categories.addTitle));
  await type(strings.categories.nameLabel, 'Пътувания');
  // The dialog lies over the form, so its Save is the last one.
  await fireEvent.press(screen.getAllByText(strings.categories.save).at(-1)!);

  await waitFor(() => expect(screen.getByLabelText('Пътувания')).toBeChecked());
  expect(screen.getByLabelText(text.amount).props.value).toBe('30');

  await press(text.save);
  expect(await screen.findByText('Пътувания')).toBeVisible();
  expect(screen.getByText('€30.00')).toBeVisible();
});

test('when the new category cannot be saved, the form stays as it was', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest.spyOn(categoriesDb, 'addCategory').mockRejectedValueOnce(new Error('disk full'));
  await fireEvent.press(screen.getByLabelText(fun));
  await fireEvent.press(screen.getByLabelText(strings.categories.addTitle));
  await type(strings.categories.nameLabel, 'Travel');
  await fireEvent.press(screen.getAllByText(strings.categories.save).at(-1)!);

  await waitFor(() => expect(alert).toHaveBeenCalledWith(strings.saveFailed));
  expect(screen.queryByLabelText('Travel')).toBeNull();
  expect(screen.getByLabelText(fun)).toBeChecked();
});
