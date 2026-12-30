import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import type { Expense, Part } from '@/db/expenses';
import { strings } from '@/i18n';
import { search, toIndex } from '@/lib/search';

import { goBackOnPhone, markForSavings, pickNext, press, setClock, type } from './helpers';

const text = strings.search;
const form = strings.expenses;
const [food, bills, fun, , , unexpected] = strings.categories.defaults;

// Not inside a describe: the screen has to close before the clock runs again.
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

/** Opens a found expense. Home can have the same one, under the search. */
const openFound = async (name: string) =>
  fireEvent.press((await screen.findAllByLabelText(new RegExp(`^${name}, `))).at(-1)!);

describe('finding', () => {
  const part = (categoryName: string): Part => ({
    amount: 100,
    categoryId: 9,
    categoryName,
    categoryColor: 0,
    isSaving: false,
  });
  const expense = (description: string, amount: number, categoryName: string, parts: Part[] = []) =>
    ({ ...part(categoryName), description, amount, parts }) as Expense;
  const index = toIndex([
    expense('Barber', 5500, 'Personal'),
    expense('НАЕМ София', 40000, 'Сметки'),
    expense('Billa', 2340, 'Food', [part('Gifts')]),
    expense('', 5540, 'Food & Drinks'),
    expense('iPhone 55', 99900, 'Phone'),
  ]);
  const find = (query: string) =>
    search(index, query).map(({ description, categoryName }) => description || categoryName);

  test.each([
    ['barber', ['Barber']],
    ['BAR', ['Barber']],
    ['наем', ['НАЕМ София']],
    ['софия наем', ['НАЕМ София']],
    ['  наем  400 ', ['НАЕМ София']],
    ['food', ['Billa', 'Food & Drinks']],
    ['gifts', ['Billa']],
    ['55', ['Barber', 'Food & Drinks', 'iPhone 55']],
    ['55,4', ['Food & Drinks']],
    ['55.00', ['Barber']],
    ['5500', []],
    ['barber food', []],
    ['*', []],
    ['%', []],
    ['', []],
    ['   ', []],
  ])('"%s" finds %j', (query, found) => {
    expect(find(query)).toEqual(found);
  });
});

/** Adds an expense on Home. */
async function add(amount: string, description: string, category: string, date?: Date) {
  await press(form.add);
  await type(form.amount, amount);
  await type(form.description, description);
  await fireEvent.press(await screen.findByLabelText(category));
  if (date) {
    pickNext(date);
    await press(form.today);
  }
  await press(strings.save);
  await waitFor(() => expect(screen.queryByText(form.addTitle)).toBeNull());
}

describe('the search on Home', () => {
  const message = () => screen.getByTestId('found');

  beforeEach(async () => {
    setClock(new Date(2026, 11, 28, 9));
    await renderRouter('./src/app');
    await add('55', 'Barber', fun, new Date(2025, 4, 3));
    await add('60', 'Barber', fun);
    await markForSavings(unexpected);
    await add('100', 'Barber shares', unexpected);
    await add('400', 'Наем', bills);
    await fireEvent.press(await screen.findByLabelText(text.open));
  });

  test('finds expenses of all years, with savings apart from the total', async () => {
    expect(message()).toHaveTextContent(text.hint);
    await type(text.field, 'barber');

    expect(message()).toHaveTextContent('3 expenses · Spent €115.00 · Savings €100.00');
    expect(screen.getByText(`${fun} · 3 May 2025`)).toBeVisible();
    await type(text.field, 'shares');
    expect(message()).toHaveTextContent('1 expense · Savings €100.00');
    await type(text.field, 'наем');
    expect(message()).toHaveTextContent('1 expense · Spent €400.00');
    await type(text.field, 'taxi ');
    expect(message()).toHaveTextContent('Nothing found for “taxi”.');
    await type(text.field, '');
    expect(message()).toHaveTextContent(text.hint);
  });

  test('a found expense can be changed and deleted, and the search follows', async () => {
    await type(text.field, 'barber');
    await openFound('Barber, €55.00');
    await screen.findByText(form.editTitle);
    await type(form.amount, '50');
    await fireEvent.press(screen.getByLabelText(food));
    await press(strings.save);
    await waitFor(() => expect(screen.queryByText(form.editTitle)).toBeNull());
    expect(message()).toHaveTextContent('3 expenses · Spent €110.00 · Savings €100.00');

    await openFound('Barber, €50.00');
    await press(form.deleteThis);
    await press(strings.delete);
    await waitFor(() => expect(message()).toHaveTextContent(/^2 expenses/));

    // Home is on the month of the changed expense.
    await press(text.close);
    expect(screen.queryByLabelText(text.field)).toBeNull();
    expect(await screen.findByText(strings.home.empty('May 2025'))).toBeVisible();
  });

  test('the back button of the phone closes the open expense first, then the search', async () => {
    await type(text.field, 'barber');
    await openFound('Barber, €60.00');
    await screen.findByText(form.editTitle);
    await goBackOnPhone();
    expect(screen.queryByText(form.editTitle)).toBeNull();
    expect(screen.getByLabelText(text.field).props.value).toBe('barber');

    await goBackOnPhone(screen.getByLabelText(text.field));
    expect(screen.queryByLabelText(text.field)).toBeNull();
  });
});
