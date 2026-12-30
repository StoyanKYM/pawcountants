import * as expoCamera from 'expo-camera';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { strings } from '@/i18n';
import { payments } from '@/lib/payment';

import { markForSavings, openTab, press, row, setClock, type } from './helpers';

const { getCamera, setCameraPermission } = expoCamera as unknown as {
  getCamera: () => Required<expoCamera.CameraViewProps>;
  setCameraPermission: (now: { granted: boolean; canAskAgain: boolean }) => void;
};

const text = strings.payment;
const form = strings.expenses;
const [, bills, , , , unexpected] = strings.categories.defaults;

const choose = (label: string) => fireEvent.press(screen.getByRole('radio', { name: label }));
/** The way of paying that is chosen in the open form, or null. */
const chosen = () =>
  payments.find(
    (payment) => screen.getByRole('radio', { name: text[payment] }).props.accessibilityState.checked
  ) ?? null;

/** Adds an expense on Home. Without a payment, the form keeps what it opened with. */
async function add(amount: string, payment?: string, category = bills) {
  await press(form.add);
  await type(form.amount, amount);
  await type(form.description, category);
  if (payment) {
    await choose(payment);
  }
  await choose(category);
  await press(strings.save);
  await waitFor(() => expect(screen.queryByText(form.addTitle)).toBeNull());
}

beforeEach(async () => {
  setClock(new Date(2026, 11, 27, 20));
  setCameraPermission({ granted: true, canAskAgain: true });
  await renderRouter('./src/app');
  await screen.findByText(strings.home.first('December'));
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('nothing is chosen in a new expense, also after one that was paid in cash', async () => {
  await press(form.add);
  expect(chosen()).toBeNull();
  await press(strings.cancel);

  await add('5', text.cash);
  await press(form.add);
  // Time for anything that the form could still load.
  await act(async () => {});
  expect(chosen()).toBeNull();
  await choose(text.crypto);
  expect(chosen()).toBe('crypto');
  // Closing the form without saving is forgotten too.
  await press(strings.cancel);
  await press(form.add);
  await act(async () => {});
  expect(chosen()).toBeNull();
});

test('a suggestion fills in the expense, but not how it was paid', async () => {
  await press(form.add);
  await type(form.description, 'Cinema');
  await type(form.amount, '9');
  await choose(text.cash);
  await choose(bills);
  await press(strings.save);
  await waitFor(() => expect(screen.queryByText(form.addTitle)).toBeNull());

  await press(form.add);
  await type(form.description, 'Cin');
  await fireEvent.press(await screen.findByHintText(form.suggestionHint));
  expect(screen.getByLabelText(form.description).props.value).toBe('Cinema');
  expect(chosen()).toBeNull();
});

test('a saved expense shows how it was paid, and an old one never guesses', async () => {
  await add('5');
  await add('7', text.card);

  await fireEvent.press(await row(bills, '€5.00'));
  await act(async () => {});
  expect(chosen()).toBeNull();
  await press(strings.save);
  await waitFor(() => expect(screen.queryByText(form.editTitle)).toBeNull());

  await fireEvent.press(await row(bills, '€7.00'));
  expect(chosen()).toBe('card');
  await choose(text.cash);
  await press(strings.save);
  await waitFor(() => expect(screen.queryByText(form.editTitle)).toBeNull());
  await fireEvent.press(await row(bills, '€7.00'));
  expect(chosen()).toBe('cash');
});

test('nothing is chosen for a scanned receipt either', async () => {
  await add('5', text.cash);
  await openTab(strings.scan.title);
  await screen.findByText(strings.scan.hint);
  await act(async () =>
    getCamera().onBarcodeScanned({
      type: 'qr',
      data: '50123456*0012345*2026-12-26*18:42:10*23.40',
      cornerPoints: [],
      bounds: { origin: { x: 0, y: 0 }, size: { width: 0, height: 0 } },
    })
  );
  await screen.findByText(form.addTitle);
  await act(async () => {});
  expect(chosen()).toBeNull();
});

test('a recurring expense starts without a choice, and its reminder keeps the one it gets', async () => {
  await add('5', text.cash);
  await openTab(strings.settings.title);
  await press(strings.recurring.add);
  expect(chosen()).toBeNull();
  await choose(text.crypto);
  await type(strings.recurring.name, 'Electricity');
  await choose(strings.recurring.notFixed);
  await choose(bills);
  await press(strings.save);
  await waitFor(() => expect(screen.queryByText(strings.recurring.addTitle)).toBeNull());
  await fireEvent.press(await row('Electricity', strings.recurring.varies));
  expect(chosen()).toBe('crypto');
  await press(strings.cancel);

  await openTab(strings.home.title);
  await fireEvent.press(await row('Electricity', strings.reminders.enter));
  await act(async () => {});
  expect(chosen()).toBe('crypto');
});

test('the report adds up the ways of paying, without savings', async () => {
  await add('5');
  await openTab(strings.reports.title);
  await screen.findByText(strings.reports.highlights);
  // Nobody has said anything yet, so there is nothing to show.
  expect(screen.queryByText(text.title)).toBeNull();

  await openTab(strings.home.title);
  await add('30', text.cash);
  await add('10', text.card);
  await markForSavings(unexpected);
  await add('100', text.card, unexpected);
  await openTab(strings.reports.title);
  expect(await screen.findByText(text.title)).toBeVisible();
  expect(await screen.findByLabelText(`${text.cash}: €30.00`)).toBeVisible();
  expect(screen.getByLabelText(`${text.card}: €10.00`)).toBeVisible();
  expect(screen.getByLabelText(`${text.unknown}: €5.00`)).toBeVisible();
  expect(screen.queryByLabelText(new RegExp(text.crypto))).toBeNull();
});

test('an empty month that is not the current one does not ask for anything', async () => {
  await fireEvent.press(screen.getByLabelText(strings.home.previousMonth));
  expect(await screen.findByText(strings.home.empty('November 2026'))).toBeVisible();
  expect(screen.queryByText(strings.home.scan)).toBeNull();
});

test('the empty current month opens the camera, and goes away with the first expense', async () => {
  await press(strings.home.scan);
  expect(await screen.findByText(strings.scan.hint)).toBeVisible();

  await openTab(strings.home.title);
  await add('5');
  expect(await row(bills, '€5.00')).toBeVisible();
  expect(screen.queryByText(strings.home.first('December'))).toBeNull();
});
