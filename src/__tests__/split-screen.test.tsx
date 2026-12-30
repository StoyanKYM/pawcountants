import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import * as expensesDb from '@/db/expenses';
import { strings } from '@/i18n';

import { markForSavings, openTab, press, row, setClock, type } from './helpers';

const text = strings.split;
const form = strings.expenses;
const [food, bills, fun, , transport, unexpected] = strings.categories.defaults;

/** Two forms can be open, one over the other. The upper one comes last. */
const chooseOnTop = (category: string) =>
  fireEvent.press(screen.getAllByLabelText(category).at(-1)!);
const valueOf = (label: string) => screen.getByLabelText(label).props.value;
/** A part in the expense form, for example "Food, €10.00". */
const part = (category: string, amount: string) =>
  screen.queryByLabelText(`${category}, ${amount}`);
/** The category of the expense itself, which gets what the parts leave. */
const rest = (amount: string, category = bills) =>
  screen.queryByLabelText(`${category}, ${amount}, ${text.rest}`);
const total = (category: string, amount: string) =>
  screen.findByLabelText(`${category}: ${amount}`);

async function addPart(amount: string, category: string, button = text.start) {
  await press(button);
  await type(text.amount, amount);
  await chooseOnTop(category);
  await press(text.done);
}

/** An expense of €23.40 from Billa, still open and not split. */
beforeEach(async () => {
  setClock(new Date(2026, 11, 27, 20));
  await renderRouter('./src/app');
  await markForSavings(unexpected);
  await press(form.add);
  await type(form.amount, '23.40');
  await type(form.description, 'Billa');
  await fireEvent.press(await screen.findByLabelText(bills));
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('a split expense is one row, and every category gets its part', async () => {
  await addPart('10', food);
  expect(part(food, '€10.00')).toBeVisible();
  expect(rest('€13.40')).toBeVisible();
  await addPart('3.40', unexpected, text.add);
  expect(rest('€10.00')).toBeVisible();
  expect(screen.queryByText(text.tooMuch('€23.40'))).toBeNull();
  await press(strings.save);

  expect(await row('Billa', '€23.40')).toBeVisible();
  expect(screen.getByText(`${bills}, ${food}, ${unexpected} · 27 Dec`)).toBeVisible();
  expect(await total(bills, '€10.00')).toBeVisible();
  expect(await total(food, '€10.00')).toBeVisible();
  expect(await total(unexpected, '€3.40')).toBeVisible();
  expect(screen.getByTestId('spent')).toHaveTextContent('€20.00');
  expect(screen.getByTestId('saved')).toHaveTextContent(strings.home.saved('€3.40'));
});

test('the rest goes to the category of the expense, also when that one changes', async () => {
  await addPart('10', food);
  await fireEvent.press(screen.getByLabelText(transport));
  expect(rest('€13.40', transport)).toBeVisible();
  expect(rest('€13.40')).toBeNull();

  await type(form.amount, '30');
  expect(rest('€20.00', transport)).toBeVisible();
  await press(strings.save);
  expect(await total(transport, '€20.00')).toBeVisible();
});

test('a part opens with a tap, and the rest only shows its amount', async () => {
  await addPart('10', food);
  expect(part(food, '€10.00')).toHaveProp('accessibilityRole', 'button');
  expect(part(food, '€10.00')).toHaveProp('accessibilityHint', text.editHint);

  // A screen reader reads it as one line, and again when the amount changes.
  expect(rest('€13.40')).toHaveProp('accessible', true);
  expect(rest('€13.40')).not.toHaveProp('accessibilityRole', 'button');
  expect(rest('€13.40')!.parent).toHaveProp('accessibilityLiveRegion', 'polite');
});

test('a part cannot go to the category that gets the rest', async () => {
  const buttons = (category: string) => screen.getAllByRole('radio', { name: category });
  await press(text.start);
  expect(buttons(food)).toHaveLength(2); // In the form of the expense and in the one of the part.
  expect(buttons(bills)).toHaveLength(1);

  // Its name is still taken.
  await fireEvent.press(screen.getAllByLabelText(strings.categories.addTitle).at(-1)!);
  await type(strings.categories.nameLabel, bills);
  await fireEvent.press(screen.getAllByText(strings.save).at(-1)!);
  expect(screen.getByText(strings.categories.nameTaken)).toBeVisible();
});

test('a part stays in its category when the expense moves to the same one', async () => {
  await addPart('10', food);
  await fireEvent.press(screen.getByLabelText(food));
  expect(rest('€13.40', food)).toBeVisible();

  await fireEvent.press(part(food, '€10.00')!);
  const buttons = screen.getAllByRole('radio', { name: food });
  expect(buttons.map(({ props }) => props.accessibilityState.checked)).toEqual([true, true]);
  await press(text.done);
  await press(strings.save);
  expect(await total(food, '€23.40')).toBeVisible();
});

test('before a category is chosen, the form says where the rest goes', async () => {
  await press(strings.cancel);
  await press(form.add);
  await type(form.amount, '23.40');
  await addPart('10', food);
  expect(screen.getByText(text.restWithoutCategory('€13.40'))).toBeVisible();

  await press(text.add);
  await type(text.amount, '13.40');
  await press(text.done);
  expect(screen.getByText(text.amountError('€13.40'))).toBeVisible();
});

test('a saved split opens again, and a part can be changed or removed', async () => {
  await addPart('10', food);
  await addPart('2', fun, text.add);
  await press(strings.save);
  await press('Billa');
  await screen.findByText(form.editTitle);

  await fireEvent.press(part(food, '€10.00')!);
  expect(screen.getByText(text.editTitle)).toBeVisible();
  expect(valueOf(text.amount)).toBe('10.00');
  await type(text.amount, '12,5');
  await chooseOnTop(transport);
  await press(text.done);
  await fireEvent.press(part(fun, '€2.00')!);
  await press(text.remove);

  expect(screen.queryByLabelText(text.amount)).toBeNull(); // The form of the part is closed.
  expect(part(food, '€10.00')).toBeNull();
  expect(part(fun, '€2.00')).toBeNull();
  expect(part(transport, '€12.50')).toBeVisible();
  await press(strings.save);
  expect(await total(transport, '€12.50')).toBeVisible();
  expect(await total(bills, '€10.90')).toBeVisible();
  expect(screen.queryByLabelText(new RegExp(`^${food}: `))).toBeNull();
});

test('leaving the part, or the whole form, changes nothing', async () => {
  await press(text.start);
  await type(text.amount, '10');
  await fireEvent.press(screen.getAllByText(strings.cancel).at(-1)!);
  expect(screen.queryByText(text.rest)).toBeNull();

  await press(strings.save);
  await press('Billa');
  await addPart('10', food);
  await press(strings.cancel);
  expect(await total(bills, '€23.40')).toBeVisible();
});

test('a part must be less than what is left', async () => {
  const tooHigh = text.amountError('€3.40', bills);
  await addPart('20', food);
  await press(text.add);
  expect(screen.queryByText(tooHigh)).toBeNull(); // Not before the first try.
  expect(screen.queryByText(form.categoryError)).toBeNull();
  await press(text.done);
  expect(screen.getByText(tooHigh)).toBeVisible();
  expect(screen.getByText(form.categoryError)).toBeVisible();

  await type(text.amount, '3.40');
  expect(screen.getByText(tooHigh)).toBeVisible();
  await type(text.amount, '3.39');
  expect(screen.queryByText(tooHigh)).toBeNull();
  await chooseOnTop(fun);
  await press(text.done);
  expect(rest('€0.01')).toBeVisible();
});

test('a part can grow up to its own place in the split', async () => {
  await addPart('20', food);
  await fireEvent.press(part(food, '€20.00')!);
  await type(text.amount, '23.39');
  await press(text.done);

  expect(part(food, '€23.39')).toBeVisible();
});

test('when the whole amount gets smaller than the parts, it is not saved', async () => {
  await addPart('10', food);
  await type(form.amount, '10');
  expect(screen.getByText(text.tooMuch('€10.00'))).toBeVisible();
  expect(screen.queryByText(text.rest)).toBeNull();

  await press(strings.save);
  // Now also at the amount, because the split can be out of view.
  expect(screen.getAllByText(text.tooMuch('€10.00'))).toHaveLength(2);
  expect(screen.getByText(form.addTitle)).toBeVisible();

  await type(form.amount, '10.01');
  await press(strings.save);
  expect(await total(bills, '€0.01')).toBeVisible();
});

test('there is no other part when only the last cent is left', async () => {
  await addPart('23.38', food);
  await addPart('0.02', fun, text.add);
  expect(screen.getByText(text.amountError('€0.02', bills))).toBeVisible();
  await fireEvent.press(screen.getAllByText(strings.cancel).at(-1)!);
  await fireEvent.press(part(food, '€23.38')!);
  await type(text.amount, '23.39');
  await press(text.done);
  expect(screen.queryByText(text.add)).toBeNull();

  await fireEvent.press(part(food, '€23.39')!);
  await press(text.remove);
  expect(screen.getByText(text.start)).toBeVisible();
  await type(form.amount, '0.01');
  expect(screen.queryByText(text.title)).toBeNull();
});

test('a part that no longer fits can only be removed, and the form says so', async () => {
  await addPart('10', food);
  await addPart('5', fun, text.add);
  await type(form.amount, '4');
  expect(screen.queryByText(text.add)).toBeNull();
  await fireEvent.press(part(fun, '€5.00')!);
  await type(text.amount, '1');
  await press(text.done);
  expect(screen.getByText(text.noRoom)).toBeVisible();

  await press(text.remove);
  await fireEvent.press(part(food, '€10.00')!);
  await type(text.amount, '3.99');
  await press(text.done);
  expect(rest('€0.01')).toBeVisible();
});

test('it can be split before the amount is known', async () => {
  await type(form.amount, '');
  await addPart('10', food);
  expect(part(food, '€10.00')).toBeVisible();
  expect(screen.queryByText(text.rest)).toBeNull();
  await press(strings.save);
  expect(screen.getByText(form.amountError)).toBeVisible();
});

test('a new category can be added for a part', async () => {
  await press(text.start);
  await type(text.amount, '10');
  await fireEvent.press(screen.getAllByLabelText(strings.categories.addTitle).at(-1)!);
  await type(strings.categories.nameLabel, 'Toys');
  await fireEvent.press(screen.getAllByText(strings.save).at(-1)!);
  await waitFor(() => expect(screen.getAllByLabelText('Toys').at(-1)).toBeChecked());
  await press(text.done);

  expect(part('Toys', '€10.00')).toBeVisible();
});

test('an old expense without a description still names every category, and asks for one', async () => {
  // Until version 1.1.1 the description could stay empty.
  const { addExpense } = expensesDb;
  jest
    .spyOn(expensesDb, 'addExpense')
    .mockImplementationOnce((db, expense) => addExpense(db, { ...expense, description: '' }));
  await addPart('10', food);
  await press(strings.save);

  expect(await row(bills, '€23.40')).toBeVisible();
  expect(screen.getByText(`${bills}, ${food} · 27 Dec`)).toBeVisible();

  await fireEvent.press(await row(bills, '€23.40'));
  expect(screen.getByLabelText(form.description).props.autoFocus).toBe(false);
  await press(strings.save);
  expect(screen.getByText(form.descriptionError)).toBeVisible();
  await type(form.description, 'Billa');
  await press(strings.save);
  expect(await row('Billa', '€23.40')).toBeVisible();
});

test('deleting the category of a part moves the part', async () => {
  await addPart('10', food);
  await press(strings.save);
  await row('Billa', '€23.40');
  await openTab(strings.settings.title);
  await fireEvent.press(await screen.findByLabelText(strings.categories.edit(food)));
  await press(strings.delete);
  expect(await screen.findByText(strings.categories.moveExpenses(1, 0))).toBeVisible();
  await chooseOnTop(bills);
  await press(strings.delete);
  await waitFor(() => expect(screen.queryByLabelText(strings.categories.edit(food))).toBeNull());

  await openTab(strings.home.title);
  expect(await total(bills, '€23.40')).toBeVisible();
  expect(screen.getByText(`${bills} · 27 Dec`)).toBeVisible();
});
