import * as expoCamera from 'expo-camera';
import * as expoFileSystem from 'expo-file-system';
import * as expoImageManipulator from 'expo-image-manipulator';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert, Linking } from 'react-native';

import * as expensesDb from '@/db/expenses';
import { strings } from '@/i18n';
import { formatDate } from '@/lib/dates';

import {
  doubleTap,
  goBackOnPhone,
  openTab,
  press,
  row,
  setClock,
  tapOnly,
  type,
  watchAppState,
} from './helpers';

type Permission = { granted: boolean; canAskAgain: boolean };

/** The stand-in from __mocks__/expo-camera.js. */
const {
  getCamera,
  setPicture,
  setCameraPermission,
  failNextPermission,
  takePictureAsync,
  scanFromURLAsync,
} = expoCamera as unknown as {
  getCamera: () => Required<expoCamera.CameraViewProps> | null;
  setCameraPermission: (now: Permission, answer?: Permission) => void;
  failNextPermission: () => void;
  /** What the next pictures hold. */
  setPicture: (...codes: (string | SmallCode)[]) => void;
  takePictureAsync: jest.Mock;
  scanFromURLAsync: jest.Mock;
};
/** The stand-in from __mocks__/expo-image-manipulator.js. */
const { open } = expoImageManipulator as unknown as { open: Set<unknown> };
/** The stand-in from __mocks__/expo-file-system.js. */
const { files } = expoFileSystem as unknown as { files: Map<string, string> };

const text = strings.scan;
const form = strings.expenses;
const [food, , , subscriptions] = strings.categories.defaults;

const pharmacy = '50123456*0012345*2026-12-26*18:42:10*23.40';
const samePharmacy = '50123456*0012399*2026-12-27*09:15:00*7.80';
const otherShop = 'AB000777*31*2026-12-27*10:00:00*16.08';
const survey = 'https://example.com/survey?id=1*2*3';

const result = (data: string): expoCamera.BarcodeScanningResult => ({
  type: 'qr',
  data,
  cornerPoints: [],
  bounds: { origin: { x: 0, y: 0 }, size: { width: 0, height: 0 } },
});

/** Holds a QR code in front of the camera. */
const show = (code: string) => act(async () => getCamera()!.onBarcodeScanned(result(code)));

/** No picture of a receipt stays on the phone, and no memory is taken. */
function expectNothingLeft() {
  expect(files.size).toBe(0);
  expect(open.size).toBe(0);
}

/** A code that Google misses in the whole picture, and where it is. */
type SmallCode = { code: string; x: number; y: number; size: number };

/** The camera needs a moment before it can take a picture. */
async function waitForCamera() {
  await screen.findByTestId('camera');
  await act(async () => getCamera()!.onCameraReady());
}

/** Takes a picture of a receipt whose code does not work live. */
async function takePicture(...codes: (string | SmallCode)[]) {
  setPicture(...codes);
  await waitForCamera();
  await press(text.takePicture);
}

const isFormOpen = () => screen.queryByText(form.addTitle) !== null;
const amount = () => screen.getByLabelText(form.amount).props.value;

/** Scans a receipt that is new, and saves it. */
async function addReceipt(code: string, category?: string) {
  await show(code);
  await screen.findByText(form.addTitle);
  if (category) {
    await type(form.description, category);
    await fireEvent.press(screen.getByLabelText(category));
  }
  await press(strings.save);
  await screen.findByText(text.added);
}

let openAgainOn: (date: Date) => Promise<void>;

async function start() {
  await renderRouter('./src/app');
  await openTab(text.title);
}

beforeEach(async () => {
  files.clear();
  open.clear();
  setPicture();
  setClock(new Date(2026, 11, 27, 20));
  openAgainOn = watchAppState();
  setCameraPermission({ granted: true, canAskAgain: true });
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('a receipt fills in the amount and the date, and becomes an expense', async () => {
  await start();
  expect(await screen.findByText(text.hint)).toBeVisible();
  await show(pharmacy);

  expect(await screen.findByText(form.addTitle)).toBeVisible();
  expect(amount()).toBe('23.40');
  expect(screen.getByLabelText(`${form.date}: ${formatDate('2026-12-26')}`)).toBeVisible();
  await press(strings.save);
  // A new cash register, so the app knows neither what it sells nor where it belongs.
  expect(screen.getByText(form.descriptionError)).toBeVisible();
  expect(screen.getByText(form.categoryError)).toBeVisible();

  await type(form.description, 'Pharmacy');
  await fireEvent.press(screen.getByLabelText(food));
  await press(strings.save);
  expect(await screen.findByText(text.added)).toBeVisible();
  expect(screen.getByText(text.addedDetails('€23.40', formatDate('2026-12-26')))).toBeVisible();

  await openTab(strings.home.title);
  expect(await row('Pharmacy', '€23.40')).toBeVisible();
});

test('a receipt can be split before it is saved', async () => {
  await start();
  await show(pharmacy);
  await fireEvent.press(await screen.findByLabelText(food));
  await type(form.description, 'Pharmacy');
  await press(strings.split.start);
  await type(strings.split.amount, '10');
  await fireEvent.press(screen.getAllByLabelText(subscriptions).at(-1)!);
  await press(strings.split.done);
  await press(strings.save);
  expect(await screen.findByText(text.added)).toBeVisible();

  await openTab(strings.home.title);
  expect(await row('Pharmacy', '€23.40')).toBeVisible();
  expect(screen.getByLabelText(`${food}: €13.40`)).toBeVisible();
  expect(screen.getByLabelText(`${subscriptions}: €10.00`)).toBeVisible();
});

test('the same cash register gets its last category and description, another one does not', async () => {
  await start();
  await addReceipt(pharmacy, food);

  await press(text.again);
  await show(samePharmacy);
  await screen.findByText(form.addTitle);
  expect(amount()).toBe('7.80');
  expect(screen.getByLabelText(food)).toBeChecked();
  await type(form.description, 'Pharmacy');
  await fireEvent.press(screen.getByLabelText(subscriptions));
  await press(strings.save);

  await press(text.again);
  await show('50123456*0012400*2026-12-27*11:00:00*1.00');
  await screen.findByText(form.addTitle);
  expect(screen.getByLabelText(subscriptions)).toBeChecked();
  expect(screen.getByLabelText(form.description).props.value).toBe('Pharmacy');
  await press(strings.cancel);

  await press(text.again);
  await show(otherShop);
  await screen.findByText(form.addTitle);
  expect(screen.getByLabelText(food)).not.toBeChecked();
  expect(screen.getByLabelText(subscriptions)).not.toBeChecked();
  expect(screen.getByLabelText(form.description).props.value).toBe('');
});

test('the keyboard opens for the description only when the receipt is from a new place', async () => {
  const opensKeyboard = () => screen.getByLabelText(form.description).props.autoFocus;
  await start();
  await show(pharmacy);
  await screen.findByText(form.addTitle);
  expect(opensKeyboard()).toBe(true);
  expect(screen.getByLabelText(form.amount).props.autoFocus).toBe(false);
  await press(strings.cancel);

  await press(text.again);
  await addReceipt(pharmacy, food);
  await press(text.again);
  await show(samePharmacy);
  await screen.findByText(form.addTitle);
  expect(opensKeyboard()).toBe(false);
});

test('the same receipt is not added again, and the message shows the saved expense', async () => {
  await start();
  await addReceipt(pharmacy, food);
  await press(text.again);
  await show(pharmacy);

  expect(await screen.findByText(text.duplicate)).toBeVisible();
  expect(
    screen.getByText(text.duplicateDetails(food, '€23.40', formatDate('2026-12-26')))
  ).toBeVisible();
  expect(isFormOpen()).toBe(false);

  await openTab(strings.home.title);
  await waitFor(() => expect(screen.getByTestId('spent')).toHaveTextContent('€23.40'));
});

test('a receipt can be scanned again after its expense was deleted', async () => {
  await start();
  await addReceipt(pharmacy, food);
  await openTab(strings.home.title);
  await fireEvent.press(await row(food, '€23.40'));
  await press(form.deleteThis);
  await press(strings.delete);
  await waitFor(() => expect(screen.getByTestId('spent')).toHaveTextContent('€0.00'));

  await openTab(text.title);
  await screen.findByTestId('camera');
  await show(pharmacy);
  expect(await screen.findByText(form.addTitle)).toBeVisible();
});

test('another QR code is only pointed out, and the receipt still works after it', async () => {
  await start();
  await screen.findByTestId('camera');
  await show(survey);
  await show(survey);
  expect(screen.getByText(text.otherCode)).toBeVisible();
  expect(isFormOpen()).toBe(false);

  await show(pharmacy);
  expect(await screen.findByText(form.addTitle)).toBeVisible();
});

test('a code that the camera reports many times opens one form', async () => {
  await start();
  await screen.findByTestId('camera');
  const search = jest.spyOn(expensesDb, 'getReceiptExpense');
  const { onBarcodeScanned } = getCamera()!;
  await act(async () => {
    for (let i = 0; i < 30; i++) {
      onBarcodeScanned(result(pharmacy));
    }
  });

  expect(search).toHaveBeenCalledTimes(1);
  expect(screen.getAllByText(form.addTitle)).toHaveLength(1);
});

test('the camera is on only while it is needed', async () => {
  await renderRouter('./src/app');
  expect(getCamera()).toBeNull();

  await openTab(text.title);
  await screen.findByTestId('camera');
  await openTab(strings.home.title);
  expect(getCamera()).toBeNull();

  await openTab(text.title);
  await screen.findByTestId('camera');
  await show(pharmacy);
  await screen.findByText(form.addTitle);
  expect(getCamera()).toBeNull();

  await press(strings.cancel);
  expect(screen.getByText(text.cancelled)).toBeVisible();
  expect(getCamera()).toBeNull();
  await press(text.again);
  expect(getCamera()).not.toBeNull();
});

test('the next visit starts with the camera, not with the last message', async () => {
  await start();
  await addReceipt(pharmacy, food);
  await openTab(strings.home.title);
  await openTab(text.title);

  expect(await screen.findByTestId('camera')).toBeVisible();
  expect(screen.queryByText(text.added)).toBeNull();
});

test('the next visit does not complain about the last code', async () => {
  await start();
  await show(survey);
  expect(await screen.findByText(text.otherCode)).toBeVisible();

  await openTab(strings.home.title);
  await openTab(text.title);
  expect(await screen.findByText(text.hint)).toBeVisible();
});

test('the light can be turned on and off', async () => {
  await start();
  await screen.findByTestId('camera');
  expect(getCamera()!.enableTorch).toBe(false);
  await fireEvent.press(screen.getByLabelText(text.lightOn));
  expect(getCamera()!.enableTorch).toBe(true);
  await fireEvent.press(screen.getByLabelText(text.lightOff));
  expect(getCamera()!.enableTorch).toBe(false);
});

test('asks for the camera first, and explains why', async () => {
  setCameraPermission({ granted: false, canAskAgain: true }, { granted: true, canAskAgain: true });
  await start();
  expect(await screen.findByText(text.permission)).toBeVisible();
  expect(getCamera()).toBeNull();

  await press(text.allow);
  expect(await screen.findByTestId('camera')).toBeVisible();
});

test('after a refusal it opens the settings, and notices the change on return', async () => {
  const refused = { granted: false, canAskAgain: false };
  setCameraPermission({ granted: false, canAskAgain: true }, refused);
  const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  await start();
  await press(text.allow);
  expect(await screen.findByText(text.blocked)).toBeVisible();
  await press(text.openSettings);
  expect(openSettings).toHaveBeenCalled();

  setCameraPermission({ granted: true, canAskAgain: true });
  await openAgainOn(new Date(2026, 11, 27, 21));
  expect(await screen.findByTestId('camera')).toBeVisible();
});

test('says when the camera cannot start, and can try again', async () => {
  await start();
  await screen.findByTestId('camera');
  await act(async () => getCamera()!.onMountError({ message: 'in use' }));

  expect(screen.getByText(text.cameraFailed)).toBeVisible();
  await press(text.again);
  expect(getCamera()).not.toBeNull();
});

test('when the database cannot be read, nothing is added and it can be tried again', async () => {
  await start();
  await screen.findByTestId('camera');
  jest.spyOn(expensesDb, 'getReceiptExpense').mockRejectedValueOnce(new Error('busy'));
  await show(pharmacy);
  expect(await screen.findByText(text.readFailed)).toBeVisible();

  await press(text.again);
  await show(pharmacy);
  expect(await screen.findByText(form.addTitle)).toBeVisible();
});

test('when the database answers after the user left, no form opens over another tab', async () => {
  await start();
  await screen.findByTestId('camera');
  let answer: (last: null) => void;
  const search = jest.spyOn(expensesDb, 'getLastFromRegister').mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        answer = resolve;
      })
  );
  await act(async () => {
    getCamera()!.onBarcodeScanned(result(pharmacy));
  });
  await waitFor(() => expect(search).toHaveBeenCalled());

  await openTab(strings.home.title);
  await act(async () => answer(null));
  // The Scan tab itself is hidden now, but its form would cover the whole phone.
  expect(screen.queryByText(form.addTitle, { includeHiddenElements: true })).toBeNull();

  await openTab(text.title);
  await screen.findByTestId('camera');
  await show(pharmacy);
  expect(await screen.findByText(form.addTitle)).toBeVisible();
});

test('says when the phone cannot ask for the camera', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  setCameraPermission({ granted: false, canAskAgain: true });
  await start();
  await screen.findByText(text.permission);
  failNextPermission();
  await press(text.allow);
  expect(alert).toHaveBeenCalledWith(text.cameraFailed);

  // A failed check on the return to the app changes nothing.
  failNextPermission();
  await openAgainOn(new Date(2026, 11, 27, 21));
  expect(screen.getByText(text.permission)).toBeVisible();
});

test('when saving fails, the form stays and the receipt can still be saved', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await start();
  await screen.findByTestId('camera');
  await show(pharmacy);
  await fireEvent.press(await screen.findByLabelText(food));
  await type(form.description, 'Pharmacy');
  jest.spyOn(expensesDb, 'addExpense').mockRejectedValueOnce(new Error('disk full'));
  await press(strings.save);
  await waitFor(() => expect(alert).toHaveBeenCalledWith(form.saveFailed));
  expect(amount()).toBe('23.40');

  await press(strings.save);
  expect(await screen.findByText(text.added)).toBeVisible();
});

test('a picture of the receipt works like its code, and is deleted', async () => {
  await start();
  await takePicture(pharmacy);

  expect(await screen.findByText(form.addTitle)).toBeVisible();
  expect(amount()).toBe('23.40');
  expect(screen.getByLabelText(`${form.date}: ${formatDate('2026-12-26')}`)).toBeVisible();
  expect(scanFromURLAsync).toHaveBeenCalledTimes(1);
  expectNothingLeft();

  await type(form.description, 'Pharmacy');
  await fireEvent.press(screen.getByLabelText(food));
  await press(strings.save);
  expect(await screen.findByText(text.added)).toBeVisible();

  // The same receipt is known after that, live and in a picture.
  await press(text.again);
  await takePicture(pharmacy);
  expect(await screen.findByText(text.duplicate)).toBeVisible();
  await press(text.again);
  await show(pharmacy);
  expect(await screen.findByText(text.duplicate)).toBeVisible();
});

test('a code that is small in the picture is found in a part of it', async () => {
  await start();
  await takePicture({ code: pharmacy, x: 1400, y: 1900, size: 153 });
  expect(await screen.findByText(form.addTitle)).toBeVisible();
  expect(amount()).toBe('23.40');
  // The whole picture and then the middle. The other parts are not needed.
  expect(scanFromURLAsync).toHaveBeenCalledTimes(2);
  expectNothingLeft();
});

test.each([
  [0, 0],
  [2400, 0],
  [0, 3400],
  [2400, 3400],
])('a small code is found also in the corner at %s, %s', async (x, y) => {
  await start();
  await takePicture({ code: pharmacy, x, y, size: 600 });
  expect(await screen.findByText(form.addTitle)).toBeVisible();
  expectNothingLeft();
});

test('the receipt is found between other codes in the picture', async () => {
  await start();
  await takePicture(survey, pharmacy);
  expect(await screen.findByText(form.addTitle)).toBeVisible();
  expect(amount()).toBe('23.40');
});

test.each([
  ['no code', []],
  ['only another code', [survey]],
])('a picture with %s can be taken again', async (_, codes) => {
  await start();
  await takePicture(...codes);
  expect(await screen.findByText(text.notFound)).toBeVisible();
  expect(getCamera()).toBeNull();
  expectNothingLeft();

  await press(text.pictureAgain);
  await takePicture(pharmacy);
  expect(await screen.findByText(form.addTitle)).toBeVisible();
});

test('without a code the expense can be typed in', async () => {
  await start();
  await takePicture();
  await press(text.byHand);
  expect(await screen.findByText(form.addTitle)).toBeVisible();
  expect(amount()).toBe('');
  expect(screen.getByLabelText(new RegExp(`^${form.date}: .*`))).toBeVisible();

  await type(form.amount, '5');
  await type(form.description, 'Market');
  await fireEvent.press(screen.getByLabelText(food));
  await press(strings.save);
  expect(
    await screen.findByText(text.addedDetails('€5.00', formatDate('2026-12-27')))
  ).toBeVisible();

  // Nothing ties it to a receipt, so a second one is fine too.
  await press(text.again);
  await takePicture();
  await press(text.byHand);
  await goBackOnPhone();
  expect(await screen.findByText(text.cancelled)).toBeVisible();
  await openTab(strings.home.title);
  expect(await row('Market', '€5.00')).toBeVisible();
});

test('a picture can be taken only when the camera is ready', async () => {
  await start();
  await screen.findByTestId('camera');
  await press(text.takePicture);
  expect(takePictureAsync).not.toHaveBeenCalled();

  await takePicture();
  expect(takePictureAsync).toHaveBeenCalledTimes(1);
});

test('the app stops reading when the user leaves', async () => {
  await start();
  await waitForCamera();
  let answer: (codes: { data: string }[]) => void;
  scanFromURLAsync.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        answer = resolve;
      })
  );
  await tapOnly(text.takePicture);
  await openTab(strings.home.title);
  await act(async () => answer([]));
  expect(scanFromURLAsync).toHaveBeenCalledTimes(1);
  expectNothingLeft();
});

test('two quick taps take one picture, and the screen says that it is being read', async () => {
  await start();
  await waitForCamera();
  let answer: (photo: { uri: string }) => void;
  takePictureAsync.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        answer = resolve;
      })
  );
  await doubleTap(text.takePicture);
  expect(takePictureAsync).toHaveBeenCalledTimes(1);
  expect(screen.getByText(text.holdStill)).toBeVisible();
  expect(screen.getByText(text.reading)).toBeVisible();
  expect(getCamera()).not.toBeNull();

  await act(async () => answer({ uri: 'file:///cache/Camera/1.jpg' }));
  expect(await screen.findByText(text.notFound)).toBeVisible();
});

test.each([
  ['cannot take the picture', () => takePictureAsync.mockRejectedValue(new Error('closed'))],
  ['gives no picture', () => takePictureAsync.mockResolvedValue(undefined)],
  ['cannot read the picture', () => scanFromURLAsync.mockRejectedValue(new Error('no ML Kit'))],
])('a phone that %s does not stop the user', async (_, fail) => {
  await start();
  await waitForCamera();
  fail();
  await press(text.takePicture);
  expect(await screen.findByText(text.notFound)).toBeVisible();
  expectNothingLeft();
});

test.each([
  ['the picture', () => takePictureAsync.mockReturnValue(new Promise(() => {}))],
  ['its codes', () => scanFromURLAsync.mockReturnValue(new Promise(() => {}))],
])('the user does not wait for ever for %s', async (_, hang) => {
  await start();
  await waitForCamera();
  hang();
  await tapOnly(text.takePicture);
  await act(async () => jest.advanceTimersByTime(14_000));
  expect(screen.getByText(text.reading)).toBeVisible();
  await act(async () => jest.advanceTimersByTime(1_000));
  expect(await screen.findByText(text.notFound)).toBeVisible();
  expectNothingLeft();
});

test('a code that the camera sees during the picture wins', async () => {
  await start();
  await waitForCamera();
  let answer: (codes: { data: string }[]) => void;
  scanFromURLAsync.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        answer = resolve;
      })
  );
  await tapOnly(text.takePicture);
  await show(pharmacy);
  expect(await screen.findByText(form.addTitle)).toBeVisible();

  await act(async () => answer([]));
  expect(screen.getByText(form.addTitle)).toBeVisible();
  expect(amount()).toBe('23.40');
  expectNothingLeft();
});

test('a picture that is read after the user left opens nothing', async () => {
  await start();
  await waitForCamera();
  let answer: (codes: { data: string }[]) => void;
  scanFromURLAsync.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        answer = resolve;
      })
  );
  await tapOnly(text.takePicture);
  await openTab(strings.home.title);
  await openTab(text.title);
  await waitForCamera();
  // The last picture must not block the next one.
  expect(screen.getByText(text.takePicture)).toBeVisible();

  await act(async () => answer([{ data: pharmacy }]));
  expect(screen.queryByText(form.addTitle, { includeHiddenElements: true })).toBeNull();
  expectNothingLeft();

  await takePicture(otherShop);
  expect(await screen.findByText(form.addTitle)).toBeVisible();
  expect(amount()).toBe('16.08');
});
