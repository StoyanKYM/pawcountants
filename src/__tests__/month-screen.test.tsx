import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert, StyleSheet } from 'react-native';

import * as expensesDb from '@/db/expenses';
import { strings } from '@/i18n';

import { openTab, pickNext, press, setClock, type, watchAppState } from './helpers';

const text = strings.home;
const form = strings.expenses;
const investments = 'Investments';
const [bills, fun] = strings.categories.defaults;

const goBack = () => fireEvent.press(screen.getByLabelText(text.previousMonth));
const goForward = () => fireEvent.press(screen.getByLabelText(text.nextMonth));

/** Adds an expense. `date` is the day picked in the calendar, today if left out. */
async function add(amount: string, category: string, date?: Date) {
  await press(form.add);
  await type(form.amount, amount);
  await fireEvent.press(await screen.findByLabelText(category));
  if (date) {
    pickNext(date);
    await press(form.today);
  }
  await press(strings.save);
  await waitFor(() => expect(screen.queryByText(form.addTitle)).toBeNull());
}

let openAgainOn: (date: Date) => Promise<void>;

beforeEach(async () => {
  setClock(new Date(2026, 11, 31, 20));
  openAgainOn = watchAppState();
  await renderRouter('./src/app');
  await screen.findByText(text.empty('December 2026'));
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('shows spending by category, with savings apart', async () => {
  await add('400', bills);
  await add('16.50', fun);
  await add('3.50', fun);
  await add('150', investments);

  expect(await screen.findByText(text.saved('€150.00'))).toBeVisible();
  expect(screen.getByTestId('spent')).toHaveTextContent('€420.00');
  expect(screen.getByLabelText(`${bills}: €400.00`)).toBeVisible();
  expect(screen.getByLabelText(`${fun}: €20.00`)).toBeVisible();
  expect(screen.getByLabelText(`${investments}: €150.00`)).toBeVisible();

  /** The length of the bar under a category. */
  const width = (label: string) => {
    const [, track] = screen.getByLabelText(label).children;
    const [bar] = typeof track === 'string' ? [] : track.children;
    return typeof bar === 'object' ? StyleSheet.flatten(bar.props.style).width : undefined;
  };
  expect(width(`${bills}: €400.00`)).toBe('100%');
  expect(width(`${fun}: €20.00`)).toBe('5%');
  // Savings stand in a list of their own, but their bars compare too.
  expect(width(`${investments}: €150.00`)).toBe('37.5%');
});

test('without savings there is no savings total', async () => {
  await add('5', fun);

  await waitFor(() => expect(screen.getByTestId('spent')).toHaveTextContent('€5.00'));
  expect(screen.queryByTestId('saved')).toBeNull();
});

test('a category marked as savings in Settings leaves the spending', async () => {
  await add('100', fun);
  await openTab(strings.settings.title);
  await fireEvent.press(await screen.findByLabelText(strings.categories.edit(fun)));
  await fireEvent.press(screen.getByRole('switch'));
  await press(strings.save);
  await waitFor(() =>
    expect(screen.getAllByText(strings.categories.savings).length).toBeGreaterThan(1)
  );

  await openTab(text.title);
  expect(await screen.findByText(text.saved('€100.00'))).toBeVisible();
  expect(screen.getByTestId('spent')).toHaveTextContent('€0.00');
});

test('the arrows go to other months, also with quick taps', async () => {
  await add('5', fun);
  await goBack();
  expect(await screen.findByText(text.empty('November 2026'))).toBeVisible();
  expect(screen.getByTestId('spent')).toHaveTextContent('€0.00');

  const { onClick } = screen.getByLabelText(text.nextMonth).props;
  await act(async () => {
    onClick();
    onClick();
  });
  expect(await screen.findByText(text.empty('January 2027'))).toBeVisible();

  await goBack();
  expect(await screen.findByText('December 2026')).toBeVisible();
  expect(screen.getByTestId('spent')).toHaveTextContent('€5.00');
});

test('after saving, the month of the expense is shown', async () => {
  await add('7', fun, new Date(2026, 9, 3));

  expect(await screen.findByText('October 2026')).toBeVisible();
  expect(screen.getByTestId('spent')).toHaveTextContent('€7.00');
});

test('in the new year the app opens on January, unless another month was chosen', async () => {
  await openAgainOn(new Date(2027, 0, 1, 9));
  expect(await screen.findByText('January 2027')).toBeVisible();

  await goBack();
  await goBack();
  await screen.findByText('November 2026');
  await openAgainOn(new Date(2027, 1, 1, 9));
  expect(screen.getByText('November 2026')).toBeVisible();

  await goForward();
  expect(await screen.findByText('December 2026')).toBeVisible();
});

test('the new year also opens on January after an expense was added from another month', async () => {
  await goBack();
  await screen.findByText('November 2026');
  await add('5', fun);
  await openAgainOn(new Date(2027, 0, 1, 9));
  expect(await screen.findByText('January 2027')).toBeVisible();
});

test('in the new year the dates on the screen get and lose their year', async () => {
  await add('5', fun, new Date(2027, 0, 5));
  expect(await screen.findByText('5 Jan 2027')).toBeVisible();

  await openAgainOn(new Date(2027, 0, 1, 9));
  expect(await screen.findByText('5 Jan')).toBeVisible();
});

test('a form that stays open overnight no longer calls its date Today', async () => {
  await press(form.add);
  expect(screen.getByText(form.today)).toBeVisible();

  await openAgainOn(new Date(2027, 0, 1, 9));
  expect(await screen.findByText('Thu, 31 Dec 2026')).toBeVisible();
  expect(screen.queryByText(form.today)).toBeNull();
});

describe('when an answer of the database is late', () => {
  let answer: (expenses: expensesDb.Expense[]) => void;
  let fail: (error: Error) => void;

  /** The next list of expenses arrives only when the test calls `answer` or `fail`. */
  const holdNextAnswer = () =>
    jest.spyOn(expensesDb, 'getExpenses').mockImplementationOnce(
      () =>
        new Promise((resolve, reject) => {
          answer = resolve;
          fail = reject;
        })
    );

  test('it does not replace a newer one', async () => {
    holdNextAnswer();
    await openTab(strings.settings.title);
    await openTab(text.title);
    await add('5', fun);
    await waitFor(() => expect(screen.getByTestId('spent')).toHaveTextContent('€5.00'));

    await act(async () => answer([]));
    expect(screen.getByTestId('spent')).toHaveTextContent('€5.00');
  });

  test('its error is not shown once the user is somewhere else', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    holdNextAnswer();
    await goBack();
    await goBack();
    await screen.findByText('October 2026');

    await act(async () => fail(new Error('busy')));
    expect(alert).not.toHaveBeenCalled();
  });
});
