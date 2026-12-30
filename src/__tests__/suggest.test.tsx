import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { prepareDatabase } from '@/db/database';
import * as expensesDb from '@/db/expenses';
import { strings } from '@/i18n';
import { suggest } from '@/lib/suggest';

import { press, setClock, type } from './helpers';

const { openTestDatabase } = jest.requireMock('expo-sqlite');
const form = strings.expenses;
const [, bills, fun, , transport] = strings.categories.defaults;

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('what fits the text', () => {
  const known = (description: string, count = 1, amount = 100): expensesDb.KnownExpense => ({
    description,
    count,
    amount,
    currency: 'EUR',
    categoryId: 1,
    categoryName: '',
    categoryColor: 0,
  });
  /** The latest first, as the database gives them. */
  const all = [
    known('Barber', 2, 6000),
    known('barber', 5, 5500),
    known('Мой Barista', 9),
    known('Bar', 1),
    known('Bank', 3),
    known('Наем София', 4),
    known('Crowbar', 7),
  ];
  const find = (text: string) => suggest(all, text).map(({ description }) => description);

  test.each([
    ['bar', ['Barber', 'Bar', 'Мой Barista']],
    ['BARB', ['Barber']],
    [' ba', ['Barber', 'Bank', 'Bar']],
    ['наем', ['Наем София']],
    ['соф', ['Наем София']],
    ['x', []],
    ['', []],
    ['  ', []],
  ])('"%s" suggests %j', (text, expected) => {
    expect(find(text)).toEqual(expected);
  });

  test('the same name in other letters counts together, with the last amount', () => {
    expect(suggest(all, 'barber')).toMatchObject([
      { description: 'Barber', count: 7, amount: 6000 },
    ]);
  });
});

test('the database gives every description once, with its last use', async () => {
  const db = openTestDatabase();
  await prepareDatabase(db);
  const add = (description: string, amount: number, categoryId: number) =>
    expensesDb.addExpense(db, {
      description,
      amount,
      categoryId,
      currency: 'EUR',
      date: '2026-12-01',
    });
  await add('Barber', 5500, 1);
  await add('', 1, 1);
  await add('Rent', 40000, 1);
  await add('Barber', 6000, 5);

  const known = await expensesDb.getKnownExpenses(db);
  expect(known).toMatchObject([
    { description: 'Barber', amount: 6000, categoryId: 5, categoryName: transport, count: 2 },
    { description: 'Rent', amount: 40000, categoryId: 1, count: 1 },
  ]);
});

describe('in the form', () => {
  const valueOf = (label: string) => screen.getByLabelText(label).props.value;
  const suggestion = (name: string) =>
    screen.queryByLabelText(new RegExp(`^${name}, €[\\d.]+, [^·]*$`));

  async function add(amount: string, description: string, category: string) {
    await press(form.add);
    await type(form.amount, amount);
    await type(form.description, description);
    await fireEvent.press(await screen.findByLabelText(category));
    await press(strings.save);
    await waitFor(() => expect(screen.queryByText(form.addTitle)).toBeNull());
  }

  beforeEach(async () => {
    setClock(new Date(2026, 11, 28, 9));
    await renderRouter('./src/app');
    await add('55', 'Barber', transport);
    await add('12', 'Bar', fun);
    await press(form.add);
    await screen.findByLabelText(bills);
    await act(async () => {});
  });

  test('a tap fills in the description, the category and an empty amount', async () => {
    expect(suggestion('Barber')).toBeNull();
    await type(form.description, 'barb');
    expect(suggestion('Bar')).toBeNull();
    await fireEvent.press(suggestion('Barber')!);

    expect(valueOf(form.description)).toBe('Barber');
    expect(valueOf(form.amount)).toBe('55.00');
    expect(screen.getByLabelText(transport)).toBeChecked();
    expect(suggestion('Barber')).toBeNull();
    await press(strings.save);
    await waitFor(() => expect(screen.getByTestId('spent')).toHaveTextContent('€122.00'));
  });

  test('an amount that is there stays', async () => {
    await type(form.amount, '60');
    await type(form.description, 'b');
    await fireEvent.press(suggestion('Barber')!);

    expect(valueOf(form.amount)).toBe('60');
    await type(form.description, 'Barber shop');
    expect(suggestion('Barber')).toBeNull();
    expect(screen.getByLabelText(transport)).toBeChecked();
  });

  test('a form that opens with a description suggests nothing until the user types', async () => {
    await press(strings.cancel);
    await press('Barber');
    await screen.findByText(form.editTitle);
    await act(async () => {});
    expect(suggestion('Barber')).toBeNull();
    await type(form.description, 'Bar');
    expect(suggestion('Barber')).toBeVisible();
  });

  test('the form works when the suggestions cannot be loaded', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    jest.spyOn(expensesDb, 'getKnownExpenses').mockRejectedValue(new Error('busy'));
    await press(strings.cancel);
    await press(form.add);
    await type(form.description, 'Bar');

    expect(suggestion('Barber')).toBeNull();
    expect(alert).not.toHaveBeenCalled();
  });
});
