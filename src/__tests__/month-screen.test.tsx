import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { AppState, type AppStateStatus } from 'react-native';

import { strings } from '@/i18n';

const text = strings.home;
const form = strings.expenses;
const investments = 'Investments';
const [bills, fun] = strings.categories.defaults;

const press = async (label: string) => fireEvent.press(await screen.findByText(label));
const goBack = () => fireEvent.press(screen.getByLabelText(text.previousMonth));
const goForward = () => fireEvent.press(screen.getByLabelText(text.nextMonth));

/** Adds an expense. `date` is the day picked in the calendar, today if left out. */
async function add(amount: string, category: string, date?: Date) {
  await press(form.add);
  await fireEvent.changeText(screen.getByLabelText(form.amount), amount);
  await fireEvent.press(await screen.findByLabelText(category));
  if (date) {
    jest
      .spyOn(DateTimePickerAndroid, 'open')
      .mockImplementation(({ onValueChange }) =>
        onValueChange?.({ nativeEvent: { timestamp: 0, utcOffset: 0 } }, date)
      );
    await press(form.today);
  }
  await press(strings.save);
  await waitFor(() => expect(screen.queryByText(form.addTitle)).toBeNull());
}

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 31, 20), doNotFake: ['setImmediate', 'nextTick'] });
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
});

test('without savings there is no savings total', async () => {
  await add('5', fun);

  await waitFor(() => expect(screen.getByTestId('spent')).toHaveTextContent('€5.00'));
  expect(screen.queryByTestId('saved')).toBeNull();
});

test('a category marked as savings in Settings leaves the spending', async () => {
  await add('100', fun);
  await fireEvent.press(screen.getByRole('tab', { name: strings.settings.title }));
  await fireEvent.press(await screen.findByLabelText(strings.categories.edit(fun)));
  await fireEvent.press(screen.getByRole('switch'));
  await press(strings.save);
  await waitFor(() =>
    expect(screen.getAllByText(strings.categories.savings).length).toBeGreaterThan(1)
  );

  await fireEvent.press(screen.getByRole('tab', { name: text.title }));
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

/** Calls what the app does when it comes back from the background. */
async function openAgain(listen: jest.SpyInstance) {
  await act(async () => {
    listen.mock.calls
      .filter(([event]) => event === 'change')
      .forEach(([, listener]) => (listener as (state: AppStateStatus) => void)('active'));
  });
}

test('in the new year the app opens on January, unless another month was chosen', async () => {
  await screen.unmount();
  const listen = jest.spyOn(AppState, 'addEventListener');
  await renderRouter('./src/app');
  await screen.findByText('December 2026');

  jest.setSystemTime(new Date(2027, 0, 1, 9));
  await openAgain(listen);
  expect(await screen.findByText('January 2027')).toBeVisible();

  await goBack();
  await goBack();
  await screen.findByText('November 2026');
  jest.setSystemTime(new Date(2027, 1, 1, 9));
  await openAgain(listen);
  expect(screen.getByText('November 2026')).toBeVisible();

  await goForward();
  expect(await screen.findByText('December 2026')).toBeVisible();
});
