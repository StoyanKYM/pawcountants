import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import * as categoriesDb from '@/db/categories';
import { strings } from '@/i18n';

import { doubleTap } from './helpers';

const text = strings.categories;
const [first, second, third] = text.defaults;

/** The category names on the screen, top to bottom. */
const shownNames = () =>
  screen
    .getAllByLabelText(/^Edit /)
    .map((row) => row.props.accessibilityLabel.replace('Edit ', ''));

async function enterName(name: string) {
  await fireEvent.changeText(screen.getByLabelText(text.nameLabel), name);
  await fireEvent.press(screen.getByText(strings.save));
}

afterEach(() => jest.restoreAllMocks());

beforeEach(async () => {
  await renderRouter('./src/app', { initialUrl: '/settings' });
  await screen.findByLabelText(text.edit(first));
});

test('adds a category at the end', async () => {
  await fireEvent.press(screen.getByText(text.add));
  expect(screen.getByRole('switch')).not.toBeChecked(); // Not for savings, unless the user says so.
  await enterName('  Travel ');

  await waitFor(() => expect(shownNames()).toEqual([...text.defaults, 'Travel']));
  expect(screen.queryByText(text.addTitle)).toBeNull();
});

test('renames a category', async () => {
  await fireEvent.press(screen.getByLabelText(text.edit(first)));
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

  await fireEvent.press(screen.getByText(strings.cancel));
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
  await fireEvent.press(screen.getByLabelText(text.edit(second)));
  await fireEvent.press(screen.getByText(strings.delete));
  expect(screen.getByText(text.deleteTitle(second))).toBeVisible();

  await fireEvent.press(screen.getByText(strings.cancel));
  expect(shownNames()).toEqual(text.defaults);

  await fireEvent.press(screen.getByText(strings.delete));
  await fireEvent.press(screen.getByText(strings.delete));
  await waitFor(() => expect(shownNames()).toEqual([first, ...text.defaults.slice(2)]));
});

test('the last category offers no delete, because every expense needs one', async () => {
  for (const name of text.defaults.slice(1)) {
    await fireEvent.press(screen.getByLabelText(text.edit(name)));
    await fireEvent.press(screen.getByText(strings.delete));
    await fireEvent.press(screen.getByText(strings.delete));
    await waitFor(() => expect(screen.queryByLabelText(text.edit(name))).toBeNull());
  }

  await fireEvent.press(screen.getByLabelText(text.edit(first)));
  expect(screen.getByText(text.editTitle)).toBeVisible();
  expect(screen.queryByText(strings.delete)).toBeNull();
});

test('offers no delete while adding a category', async () => {
  await fireEvent.press(screen.getByText(text.add));

  expect(screen.queryByText(strings.delete)).toBeNull();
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

test('a double tap on Save adds the category once', async () => {
  await fireEvent.press(screen.getByText(text.add));
  await fireEvent.changeText(screen.getByLabelText(text.nameLabel), 'Travel');
  await doubleTap(strings.save);

  await waitFor(() => expect(shownNames()).toEqual([...text.defaults, 'Travel']));
});

test('any category can be for savings, and the list shows which ones are', async () => {
  expect(screen.getAllByText(text.savings)).toHaveLength(1); // Investments

  await fireEvent.press(screen.getByLabelText(text.edit(first)));
  expect(screen.getByRole('switch')).not.toBeChecked();
  await fireEvent.press(screen.getByRole('switch'));
  expect(screen.getByRole('switch')).toBeChecked();
  await fireEvent.press(screen.getByText(strings.save));
  await waitFor(() => expect(screen.getAllByText(text.savings)).toHaveLength(2));

  await fireEvent.press(screen.getByLabelText(text.edit(first)));
  expect(screen.getByRole('switch')).toBeChecked();
  await fireEvent.press(screen.getByRole('switch'));
  await fireEvent.press(screen.getByText(strings.save));
  await waitFor(() => expect(screen.getAllByText(text.savings)).toHaveLength(1));
  expect(shownNames()).toEqual(text.defaults);
});
