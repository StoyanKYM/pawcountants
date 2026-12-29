import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import * as recurringDb from '@/db/recurring';
import { strings } from '@/i18n';
import { formatDate } from '@/lib/dates';

import { openTab, pickNext, press, row, setClock, type, watchAppState } from './helpers';

const text = strings.recurring;
const form = strings.expenses;
const { reminders } = strings;
const [bills, fun] = strings.categories.defaults;

const choose = async (label: string) => fireEvent.press(await screen.findByLabelText(label));
const plan = () => screen.getByTestId('plan');

/** Picks a day in the calendar of the open form. */
async function pickDate(date: Date) {
  pickNext(date);
  await fireEvent.press(screen.getByLabelText(new RegExp(`^${text.nextDate}: `)));
}

/** Adds a recurring expense in Settings. Without an amount it is different every time. */
async function addRecurring(name: string, amount: string | null, date?: Date) {
  await press(text.add);
  await type(text.name, name);
  if (amount === null) {
    await choose(text.notFixed);
  } else {
    await type(form.amount, amount);
  }
  if (date) {
    await pickDate(date);
  }
  await choose(bills);
  await press(strings.save);
  await waitFor(() => expect(screen.queryByText(text.addTitle)).toBeNull());
}

let openAgainOn: (date: Date) => Promise<void>;

beforeEach(async () => {
  setClock(new Date(2026, 11, 27, 20));
  openAgainOn = watchAppState();
  await renderRouter('./src/app');
  await screen.findByText(strings.home.empty('December 2026'));
  await openTab(strings.settings.title);
  await screen.findByLabelText(strings.categories.edit(bills));
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('a fixed payment is listed, and adds itself when its day comes', async () => {
  await addRecurring('Rent', '400', new Date(2027, 0, 5));
  expect(await row('Rent', '€400.00')).toBeVisible();
  expect(screen.getByText('Every month · next 5 Jan 2027')).toBeVisible();

  await openTab(strings.home.title);
  expect(await screen.findByText(strings.home.empty('December 2026'))).toBeVisible();

  await openAgainOn(new Date(2027, 0, 5, 9));
  expect(await screen.findByText('January 2027')).toBeVisible();
  expect(await row('Rent', '€400.00')).toBeVisible();
  expect(screen.getByTestId('spent')).toHaveTextContent('€400.00');
});

test('the form says what will happen', async () => {
  await press(text.add);
  expect(plan()).toHaveTextContent(text.fixedPlan(1, formatDate('2027-01-27')));

  await pickDate(new Date(2027, 0, 5));
  expect(plan()).toHaveTextContent(text.fixedPlan(0, formatDate('2027-01-05')));

  await pickDate(new Date(2026, 9, 31));
  expect(plan()).toHaveTextContent(
    `${text.fixedPlan(2, formatDate('2026-12-31'))} ${text.shortMonths}`
  );

  await choose(text.notFixed);
  expect(screen.queryByLabelText(form.amount)).toBeNull();
  expect(plan()).toHaveTextContent(
    `${text.variesPlan(2, formatDate('2026-12-31'))} ${text.shortMonths}`
  );

  await choose(text.every(12));
  expect(plan()).toHaveTextContent(text.variesPlan(1, formatDate('2027-10-31')));
});

test('every choice in the form can be taken back', async () => {
  await press(text.add);
  await type(text.name, 'Rent');
  await choose(text.notFixed);
  await choose(text.fixed);
  await type(form.amount, '400');
  await choose(text.every(12));
  await choose(text.every(1));

  // Every month has a 28th, but not a 29th.
  await pickDate(new Date(2027, 0, 28));
  expect(plan()).toHaveTextContent(text.fixedPlan(0, formatDate('2027-01-28')));
  await pickDate(new Date(2027, 0, 29));
  expect(plan()).toHaveTextContent(
    `${text.fixedPlan(0, formatDate('2027-01-29'))} ${text.shortMonths}`
  );

  await choose(bills);
  await press(strings.save);
  expect(await row('Rent', '€400.00')).toBeVisible();
  await openAgainOn(new Date(2027, 1, 1, 9));
  await openTab(strings.home.title);
  await openTab(strings.settings.title);
  expect(await screen.findByText('Every month · next 28 Feb')).toBeVisible();
});

test('explains what is missing, but not before the first try', async () => {
  await press(text.add);
  for (const error of [text.nameError, form.amountError, form.categoryError]) {
    expect(screen.queryByText(error)).toBeNull();
  }
  await press(strings.save);

  expect(screen.getByText(text.nameError)).toBeVisible();
  expect(screen.getByText(form.amountError)).toBeVisible();
  expect(screen.getByText(form.categoryError)).toBeVisible();
});

test('one missing thing is enough to keep the form open', async () => {
  await press(text.add);
  await type(form.amount, '400');
  await choose(bills);
  await press(strings.save);
  expect(screen.getByText(text.nameError)).toBeVisible();

  await type(text.name, 'Rent');
  await type(form.amount, '');
  await press(strings.save);
  expect(screen.queryByText(text.nameError)).toBeNull();
  expect(screen.getByText(form.amountError)).toBeVisible();
});

test('a changing amount waits from the day itself', async () => {
  await addRecurring('Water', null);
  expect(await screen.findByText(`Every month · ${text.waiting}`)).toBeVisible();
});

test('the answer to a reminder can be split', async () => {
  await addRecurring('Electricity', null, new Date(2026, 11, 10));
  await openTab(strings.home.title);
  await fireEvent.press(await row('Electricity', reminders.enter));
  await type(form.amount, '30');
  await press(strings.split.start);
  await type(strings.split.amount, '12');
  await fireEvent.press(screen.getAllByLabelText(strings.categories.defaults[1]).at(-1)!);
  await press(strings.split.done);
  await press(strings.save);

  expect(await row('Electricity', '€30.00')).toBeVisible();
  expect(screen.getByLabelText(`${bills}: €18.00`)).toBeVisible();
  expect(screen.getByLabelText(`${strings.categories.defaults[1]}: €12.00`)).toBeVisible();
});

test('Home asks for a changing amount, and the answer becomes an expense', async () => {
  await addRecurring('Electricity', null, new Date(2026, 11, 10));
  expect(await row('Electricity', text.varies)).toBeVisible();
  expect(screen.getByText(`Every month · ${text.waiting}`)).toBeVisible();

  await openTab(strings.home.title);
  expect(await screen.findByText(`${bills} · 10 Dec`)).toBeVisible();
  await fireEvent.press(await row('Electricity', reminders.enter));
  expect(screen.getByLabelText(form.description).props.value).toBe('Electricity');
  expect(screen.getByLabelText(`${form.date}: ${formatDate('2026-12-10')}`)).toBeVisible();
  expect(screen.getByLabelText(bills)).toBeChecked();

  await type(form.amount, '18,31');
  await press(strings.save);
  expect(await row('Electricity', '€18.31')).toBeVisible();
  expect(screen.queryByText(reminders.title)).toBeNull();
});

test('a reminder can be skipped, and comes back the next month', async () => {
  await addRecurring('Water', null);
  await openTab(strings.home.title);
  await fireEvent.press(await row('Water', reminders.enter));
  expect(screen.getByText(reminders.skipHint(formatDate('2027-01-27')))).toBeVisible();
  await press(reminders.skip);

  await waitFor(() => expect(screen.queryByText(reminders.title)).toBeNull());
  expect(screen.getByText(strings.home.empty('December 2026'))).toBeVisible();

  await openAgainOn(new Date(2027, 0, 27, 9));
  expect(await row('Water', reminders.enter)).toBeVisible();
});

test('a reminder shows from its own month on, not in the months before', async () => {
  await addRecurring('Water', null);
  await openTab(strings.home.title);
  await row('Water', reminders.enter);

  await fireEvent.press(screen.getByLabelText(strings.home.previousMonth));
  await screen.findByText('November 2026');
  expect(screen.queryByText(reminders.title)).toBeNull();

  await fireEvent.press(screen.getByLabelText(strings.home.nextMonth));
  await fireEvent.press(screen.getByLabelText(strings.home.nextMonth));
  await screen.findByText('January 2027');
  expect(await row('Water', reminders.enter)).toBeVisible();
});

test('a change keeps the 31st, although a shorter month is next', async () => {
  await addRecurring('Rent', '400', new Date(2027, 0, 31));
  await openTab(strings.home.title);
  await openAgainOn(new Date(2027, 1, 1, 9));
  await openTab(strings.settings.title);
  expect(await screen.findByText('Every month · next 28 Feb')).toBeVisible();

  await fireEvent.press(await row('Rent', '€400.00'));
  expect(plan()).toHaveTextContent(new RegExp(text.shortMonths));
  await type(form.amount, '450');
  await press(strings.save);
  await row('Rent', '€450.00');

  await openAgainOn(new Date(2027, 1, 28, 9));
  await openTab(strings.home.title);
  await openTab(strings.settings.title);
  expect(await screen.findByText('Every month · next 31 Mar')).toBeVisible();
});

test('a form that stays open until the payment is due does not add it twice', async () => {
  await addRecurring('Rent', '400', new Date(2027, 0, 5));
  await fireEvent.press(await row('Rent', '€400.00'));
  expect(screen.getByText(text.editTitle)).toBeVisible();
  expect(plan()).toHaveTextContent(text.fixedPlan(0, formatDate('2027-01-05')));

  await openAgainOn(new Date(2027, 0, 5, 9));
  await waitFor(() =>
    expect(plan()).toHaveTextContent(text.fixedPlan(0, formatDate('2027-02-05')))
  );
  await press(strings.save);
  await waitFor(() => expect(screen.queryByText(text.editTitle)).toBeNull());

  await openTab(strings.home.title);
  await screen.findByText('January 2027');
  expect(await screen.findAllByLabelText(/^Rent, /)).toHaveLength(1);
  expect(screen.getByTestId('spent')).toHaveTextContent('€400.00');
});

test('the form of a changing amount says when Home asks for it', async () => {
  await press(text.add);
  await choose(text.notFixed);
  await pickDate(new Date(2027, 0, 5));

  expect(plan()).toHaveTextContent(text.variesPlan(0, formatDate('2027-01-05')));
});

test('says when the list cannot be loaded', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest.spyOn(recurringDb, 'getRecurring').mockRejectedValueOnce(new Error('busy'));
  await openTab(strings.home.title);
  await openTab(strings.settings.title);

  await waitFor(() => expect(alert).toHaveBeenCalledWith(strings.loadFailed));
});

test('a delete asks first and keeps the expenses', async () => {
  await addRecurring('Spotify', '6.99');
  await fireEvent.press(await row('Spotify', '€6.99'));
  await press(text.deleteThis);
  expect(screen.getByText(text.deleteWarning)).toBeVisible();
  await press(strings.delete);
  await waitFor(() => expect(screen.queryByText('Spotify')).toBeNull());

  await openTab(strings.home.title);
  expect(await row('Spotify', '€6.99')).toBeVisible();
});

test('a category with a recurring expense asks where to move it', async () => {
  await addRecurring('Rent', '400', new Date(2027, 0, 5));
  await fireEvent.press(await screen.findByLabelText(strings.categories.edit(bills)));
  await press(strings.delete);
  expect(await screen.findByText(strings.categories.moveExpenses(0, 1))).toBeVisible();
  await choose(fun);
  await press(strings.delete);
  await waitFor(() =>
    expect(screen.queryByLabelText(strings.categories.edit(bills))).toBeNull()
  );

  await fireEvent.press(await row('Rent', '€400.00'));
  expect(screen.getByLabelText(fun)).toBeChecked();
});

test('when saving fails, the form keeps what was typed', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest.spyOn(recurringDb, 'addRecurring').mockRejectedValueOnce(new Error('disk full'));
  await press(text.add);
  await type(text.name, 'Rent');
  await type(form.amount, '400');
  await choose(bills);
  await press(strings.save);

  await waitFor(() => expect(alert).toHaveBeenCalledWith(strings.saveFailed));
  expect(screen.getByLabelText(text.name).props.value).toBe('Rent');

  await press(strings.save);
  expect(await row('Rent', '€400.00')).toBeVisible();
});

test('a new day that starts in Settings adds the payment there too', async () => {
  await addRecurring('Rent', '400', new Date(2026, 11, 28));
  await openAgainOn(new Date(2026, 11, 28, 9));
  expect(await screen.findByText('Every month · next 28 Jan 2027')).toBeVisible();

  // The category knows about the new expense, so a delete asks where to move it.
  await fireEvent.press(screen.getByLabelText(strings.categories.edit(bills)));
  await press(strings.delete);
  expect(await screen.findByText(strings.categories.moveExpenses(1, 1))).toBeVisible();
});

test('if due payments cannot be added, the app still works and tries again', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await addRecurring('Rent', '400', new Date(2026, 11, 28));
  await openTab(strings.home.title);

  jest.spyOn(recurringDb, 'addDueExpenses').mockRejectedValueOnce(new Error('disk full'));
  await openAgainOn(new Date(2026, 11, 28, 9));
  expect(alert).toHaveBeenCalledWith(text.addDueFailed);
  expect(screen.getByText(strings.home.empty('December 2026'))).toBeVisible();

  await openAgainOn(new Date(2026, 11, 29, 9));
  expect(await row('Rent', '€400.00')).toBeVisible();
});
