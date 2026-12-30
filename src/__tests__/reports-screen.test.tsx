import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';

import { strings } from '@/i18n';

import { markForSavings, openTab, pickNext, press, setClock, type, watchAppState } from './helpers';

const text = strings.reports;
const form = strings.expenses;
const [food, bills, fun, , , unexpected] = strings.categories.defaults;

const spent = () => screen.getByTestId('spent');
const arrow = (label: string) => fireEvent.press(screen.getByLabelText(label));
/** What stands next to a label in the highlights. */
const highlight = (label: string) => within(screen.getByText(label).parent!);

/** Adds an expense on Home. */
async function add(amount: string, description: string, category: string, date: Date) {
  await press(form.add);
  await type(form.amount, amount);
  await type(form.description, description);
  await fireEvent.press(await screen.findByLabelText(category));
  pickNext(date);
  await press(form.today);
  await press(strings.save);
  await waitFor(() => expect(screen.queryByText(form.addTitle)).toBeNull());
}

async function openReports() {
  await openTab(text.title);
  await screen.findByLabelText(text.year);
}

let openAgainOn: (date: Date) => Promise<void>;

beforeEach(async () => {
  setClock(new Date(2026, 11, 27, 20));
  openAgainOn = watchAppState();
  await renderRouter('./src/app');
  await screen.findByText(strings.home.first('December'));
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('with expenses in three months', () => {
  beforeEach(async () => {
    await markForSavings(unexpected);
    await add('500', 'Rent', bills, new Date(2026, 9, 5));
    await add('100', 'Silver', unexpected, new Date(2026, 9, 6));
    await add('60', 'Rent', bills, new Date(2026, 10, 5));
    await add('30', 'Cinema', fun, new Date(2026, 11, 1));
    await add('10', 'Flowers', food, new Date(2026, 11, 2));
    await openReports();
  });

  test('the month has its name, its totals and its highlights', async () => {
    expect(screen.getByText('Your Month in Review December')).toBeVisible();
    expect(spent()).toHaveTextContent('€40.00');

    expect(highlight(text.compared('November 2026')).getByText(text.less('€20.00'))).toBeVisible();
    expect(screen.getByText(text.soFar)).toBeVisible();
    expect(highlight(text.top).getByText(fun)).toBeVisible();
    expect(screen.getByText(text.share(75))).toBeVisible();
    expect(highlight(text.biggest).getByText('Cinema')).toBeVisible();
    expect(highlight(text.biggest).getByText('€30.00 · 1 Dec')).toBeVisible();
    expect(highlight(text.count).getByText('2')).toBeVisible();
    expect(screen.queryByText(text.bars)).toBeNull();
    expect(screen.queryByText(text.mostExpensiveMonth)).toBeNull();
  });

  test('a month that is over is compared without "so far"', async () => {
    await arrow(strings.home.previousMonth);
    expect(await screen.findByText('Your Month in Review November')).toBeVisible();
    expect(screen.getByText(text.less('€440.00'))).toBeVisible();
    expect(screen.queryByText(text.soFar)).toBeNull();

    await arrow(strings.home.previousMonth);
    await screen.findByText('Your Month in Review October');
    // There is nothing before October to compare with.
    expect(screen.queryByText(/^Compared/)).toBeNull();
    expect(screen.getByTestId('saved')).toHaveTextContent('Savings €100.00');
  });

  test('a month that has not started yet is not over either', async () => {
    await openTab(strings.home.title);
    await add('15', 'Tickets', fun, new Date(2027, 0, 5));
    await openTab(text.title);
    await arrow(strings.home.nextMonth);

    expect(await screen.findByText('Your Month in Review January')).toBeVisible();
    expect(screen.getByText(text.less('€25.00'))).toBeVisible();
    expect(screen.getByText(text.soFar)).toBeVisible();
  });

  test('says when both months are the same', async () => {
    await openTab(strings.home.title);
    await add('20', 'Theater', fun, new Date(2026, 11, 3));
    await openTab(text.title);

    expect(
      await within(screen.getByText(text.compared('November 2026')).parent!).findByText(text.same)
    ).toBeVisible();
  });

  test('the year has a bar for each month, and averages over the months in use', async () => {
    await fireEvent.press(screen.getByLabelText(text.year));
    expect(await screen.findByText('Your Year in Review 2026')).toBeVisible();
    expect(spent()).toHaveTextContent('€600.00');

    expect(screen.getByLabelText('October: €500.00')).toBeEnabled();
    expect(screen.getByLabelText('January: €0.00')).toBeDisabled();
    expect(highlight(text.mostExpensiveMonth).getByText('October')).toBeVisible();
    expect(screen.getByText(text.averageHint(3))).toBeVisible();
    expect(screen.getByLabelText(`${bills}: €560.00, ${text.average('€186.67')}`)).toBeVisible();
    expect(
      screen.getByLabelText(`${unexpected}: €100.00, ${text.average('€33.33')}`)
    ).toBeVisible();
    expect(screen.queryByText(/^Compared/)).toBeNull();
  });

  test('the bars are as high as what was spent, and an empty month has none', async () => {
    await fireEvent.press(screen.getByLabelText(text.year));
    await screen.findByText('Your Year in Review 2026');

    /** The height of the bar inside a button, or nothing without a bar. */
    const height = (label: string) => {
      const [space] = screen.getByLabelText(label).children;
      const [bar] = typeof space === 'string' ? [] : space.children;
      return typeof bar === 'object' ? StyleSheet.flatten(bar.props.style).height : undefined;
    };
    const highest = height('October: €500.00');
    expect(highest).toBe(140); // All the room there is.
    expect(height('November: €60.00')).toBeCloseTo(highest * (60 / 500));
    expect(height('January: €0.00')).toBeUndefined();
  });

  test('a tap on a bar opens the month, and Year goes back to the year', async () => {
    await fireEvent.press(screen.getByLabelText(text.year));
    await fireEvent.press(await screen.findByLabelText('October: €500.00'));

    expect(await screen.findByText('Your Month in Review October')).toBeVisible();
    expect(screen.getByLabelText(text.month)).toBeChecked();
    expect(spent()).toHaveTextContent('€500.00');

    await fireEvent.press(screen.getByLabelText(text.year));
    expect(await screen.findByText('Your Year in Review 2026')).toBeVisible();
    await fireEvent.press(screen.getByLabelText(text.month));
    expect(await screen.findByText('Your Month in Review October')).toBeVisible();
  });

  test('the arrows go to other years, also with quick taps', async () => {
    await fireEvent.press(screen.getByLabelText(text.year));
    await screen.findByText('Your Year in Review 2026');
    await arrow(text.previousYear);
    expect(await screen.findByText(strings.home.empty('2025'))).toBeVisible();

    const { onClick } = screen.getByLabelText(text.nextYear).props;
    await act(async () => {
      onClick();
      onClick();
    });
    expect(await screen.findByText('Your Year in Review 2027')).toBeVisible();
  });

  test('the next year is compared with this one', async () => {
    await openTab(strings.home.title);
    await add('650', 'Rent', bills, new Date(2027, 0, 5));
    await openAgainOn(new Date(2028, 1, 1, 9));
    await openTab(text.title);
    await fireEvent.press(screen.getByLabelText(text.year));
    await screen.findByText('Your Year in Review 2028');
    await arrow(text.previousYear);

    expect(await screen.findByText('Your Year in Review 2027')).toBeVisible();
    expect(highlight(text.compared('2026')).getByText(text.more('€50.00'))).toBeVisible();
    // One month has no average.
    expect(screen.queryByText(/averages/)).toBeNull();
  });
});

test('a change on Home is in the report on the next visit', async () => {
  await openReports();
  expect(screen.getByText(strings.home.empty('December 2026'))).toBeVisible();
  expect(screen.queryByText(strings.share.button)).toBeNull(); // There is nothing to share.

  await openTab(strings.home.title);
  await add('30', 'Cinema', fun, new Date(2026, 11, 1));
  await openTab(text.title);
  await waitFor(() => expect(spent()).toHaveTextContent('€30.00'));
  expect(screen.getByText(strings.home.byCategory)).toBeVisible();
  expect(screen.queryByText(strings.home.savings)).toBeNull();
});

test('a month with only savings has no spending to show', async () => {
  await markForSavings(unexpected);
  await add('100', 'Silver', unexpected, new Date(2026, 11, 1));
  await openReports();

  expect(spent()).toHaveTextContent('€0.00');
  expect(screen.queryByText(text.top)).toBeNull();
  expect(screen.queryByText(text.biggest)).toBeNull();
  expect(screen.queryByText(strings.home.byCategory)).toBeNull();
  expect(screen.getByText(strings.home.savings)).toBeVisible();
  await fireEvent.press(screen.getByLabelText(text.year));
  await screen.findByText('Your Year in Review 2026');
  expect(screen.queryByText(text.bars)).toBeNull();
  expect(screen.queryByText(text.mostExpensiveMonth)).toBeNull();
});

test('in the new year the report moves on to January', async () => {
  await openReports();
  await openAgainOn(new Date(2027, 0, 1, 9));
  expect(await screen.findByText('Your Month in Review January')).toBeVisible();
});
