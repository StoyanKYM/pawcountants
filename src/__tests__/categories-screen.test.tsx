import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import * as categoriesDb from '@/db/categories';
import { strings } from '@/i18n';

const text = strings.categories;
const [first, second, third] = text.defaults;

/** The category names on the screen, top to bottom. */
const shownNames = () =>
  screen
    .getAllByLabelText(/^Rename /)
    .map((row) => row.props.accessibilityLabel.replace('Rename ', ''));

async function enterName(name: string) {
  await fireEvent.changeText(screen.getByLabelText(text.nameLabel), name);
  await fireEvent.press(screen.getByText(text.save));
}

afterEach(() => jest.restoreAllMocks());

beforeEach(async () => {
  await renderRouter('./src/app', { initialUrl: '/settings' });
  await screen.findByLabelText(text.rename(first));
});

test('adds a category at the end', async () => {
  await fireEvent.press(screen.getByText(text.add));
  await enterName('  Travel ');

  await waitFor(() => expect(shownNames()).toEqual([...text.defaults, 'Travel']));
  expect(screen.queryByText(text.addTitle)).toBeNull();
});

test('renames a category', async () => {
  await fireEvent.press(screen.getByLabelText(text.rename(first)));
  expect(screen.getByLabelText(text.nameLabel).props.value).toBe(first);
  await enterName('Сметки');

  await waitFor(() => expect(shownNames()[0]).toBe('Сметки'));
});

test('does not save an empty or repeated name', async () => {
  await fireEvent.press(screen.getByText(text.add));
  await enterName('   ');
  expect(screen.getByText(text.addTitle)).toBeVisible();

  await enterName(second.toUpperCase());
  expect(screen.getByText(text.nameTaken)).toBeVisible();

  await fireEvent.press(screen.getByText(text.cancel));
  expect(shownNames()).toEqual(text.defaults);
});

test('moves a category with quick taps and keeps the order', async () => {
  await fireEvent.press(screen.getByLabelText(text.moveUp(third)));
  await fireEvent.press(screen.getByLabelText(text.moveUp(third)));
  await fireEvent.press(screen.getByLabelText(text.moveDown(first)));
  await act(async () => {});

  await waitFor(() => expect(shownNames().slice(0, 3)).toEqual([third, second, first]));
  expect(screen.getByLabelText(text.moveUp(third))).toBeDisabled();
});

test('deletes a category only after a confirmation', async () => {
  await fireEvent.press(screen.getByLabelText(text.rename(second)));
  await fireEvent.press(screen.getByText(text.delete));
  expect(screen.getByText(text.deleteTitle(second))).toBeVisible();

  await fireEvent.press(screen.getByText(text.cancel));
  expect(shownNames()).toEqual(text.defaults);

  await fireEvent.press(screen.getByText(text.delete));
  await fireEvent.press(screen.getByText(text.delete));
  await waitFor(() => expect(shownNames()).toEqual([first, ...text.defaults.slice(2)]));
});

test('offers no delete while adding a category', async () => {
  await fireEvent.press(screen.getByText(text.add));

  expect(screen.queryByText(text.delete)).toBeNull();
});

test('after an error, the next changes are still saved', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest.spyOn(categoriesDb, 'getCategories').mockRejectedValueOnce(new Error('busy'));
  await fireEvent.press(screen.getByLabelText(text.moveUp(second)));
  await waitFor(() => expect(alert).toHaveBeenCalledWith(strings.loadFailed));

  await fireEvent.press(screen.getByText(text.add));
  await enterName('Travel');
  await waitFor(() => expect(shownNames().at(-1)).toBe('Travel'));
  expect(shownNames()[0]).toBe(second);
});

/** Two taps so quick that the screen has no time to change in between. */
async function doubleTap(label: string) {
  let button = screen.getByText(label).parent;
  while (button && !button.props.onClick) {
    button = button.parent;
  }
  const { onClick } = button!.props;
  await act(async () => {
    onClick();
    onClick();
  });
}

test('a double tap on Save adds the category once', async () => {
  await fireEvent.press(screen.getByText(text.add));
  await fireEvent.changeText(screen.getByLabelText(text.nameLabel), 'Travel');
  await doubleTap(text.save);

  await waitFor(() => expect(shownNames()).toEqual([...text.defaults, 'Travel']));
});
