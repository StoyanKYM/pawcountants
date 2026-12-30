import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { act, fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { AppState, type AppStateStatus } from 'react-native';

import { strings } from '@/i18n';

/** What the tests of the screens share. */

export const press = async (label: string) => fireEvent.press(await screen.findByText(label));

export const type = (label: string, value: string) =>
  fireEvent.changeText(screen.getByLabelText(label), value);

export const openTab = async (name: string) =>
  fireEvent.press(await screen.findByRole('tab', { name }));

/** The row of an expense, a reminder or a recurring expense starts with its title and value. */
export const row = (title: string, value: string) =>
  screen.findByLabelText(new RegExp(`^${title}, ${value.replace('.', '\\.')}, `));

/** Says in Settings that a category is for savings, and goes back to Home. None is at first. */
export async function markForSavings(category: string) {
  await openTab(strings.settings.title);
  await fireEvent.press(await screen.findByLabelText(strings.categories.edit(category)));
  await fireEvent.press(screen.getByRole('switch'));
  await press(strings.save);
  await waitFor(() => expect(screen.queryByRole('switch')).toBeNull());
  await openTab(strings.home.title);
}

/** The next time the calendar opens, the user picks this day. */
export function pickNext(date: Date) {
  jest
    .spyOn(DateTimePickerAndroid, 'open')
    .mockImplementationOnce(({ onValueChange }) =>
      onValueChange?.({ nativeEvent: { timestamp: 0, utcOffset: 0 } }, date)
    );
}

/** Taps without waiting for what the tap starts. `press` would wait until all of it is done. */
export async function tapOnly(label: string, times = 1) {
  let button = screen.getByText(label).parent;
  while (button && !button.props.onClick) {
    button = button.parent;
  }
  const { onClick } = button!.props;
  await act(async () => {
    for (let i = 0; i < times; i++) {
      onClick();
    }
  });
}

/** Two taps so quick that the screen has no time to change in between. */
export const doubleTap = (label: string) => tapOnly(label, 2);

/** The back button of an Android phone, for the window on top. `inside` is something in it. */
export async function goBackOnPhone(inside = screen.getAllByRole('header').at(-1)!) {
  let window = inside.parent;
  while (window && !window.props.onRequestClose) {
    window = window.parent;
  }
  await fireEvent(window!, 'requestClose');
}

/** Stops the clock at this moment. The database of the tests still needs setImmediate. */
export const setClock = (now: Date) =>
  jest.useFakeTimers({ now, doNotFake: ['setImmediate', 'nextTick'] });

/**
 * Call it before the app starts. Gives a function that leaves the app in the background and
 * opens it again at another time.
 */
export function watchAppState() {
  const listeners = new Set<(state: AppStateStatus) => void>();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
    listeners.add(listener as (state: AppStateStatus) => void);
    return { remove: () => listeners.delete(listener as (state: AppStateStatus) => void) };
  });

  return async function openAgainOn(date: Date) {
    jest.setSystemTime(date);
    await act(async () => listeners.forEach((listener) => listener('active')));
  };
}
