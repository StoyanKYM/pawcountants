import { render, screen } from '@testing-library/react-native';
import { Dimensions } from 'react-native';

import { Icon } from '@/components/icon';
import { ListRow } from '@/components/list-row';

/** The size of the text in the settings of the phone. 1 is the normal one. */
const setFontScale = (fontScale: number) =>
  Dimensions.set({ window: { ...Dimensions.get('window'), fontScale } });

test('an icon keeps its size when the text of the phone is twice as large', async () => {
  setFontScale(2);
  await render(<Icon name={{ android: 'search', web: 'search' }} color="black" />);

  const letter = await screen.findByText(/./, { includeHiddenElements: true });
  // The phone makes these letters twice as large again.
  expect(letter).toHaveStyle({ fontSize: 12, lineHeight: 12 });
  expect(letter.parent).toHaveStyle({ width: 24, height: 24 });
});

test.each([
  ['next to', 1, false],
  ['below', 2, true],
])('the amount stands %s the description at size %d', async (_, fontScale, isBelow) => {
  setFontScale(fontScale);
  await render(<ListRow color={0} title="Barber" value="€55.00" />);

  const isTogether = screen.getByText('€55.00').parent === screen.getByText('Barber').parent;
  expect(isTogether).toBe(isBelow);
});
