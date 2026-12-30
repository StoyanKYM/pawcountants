import { Dimensions } from 'react-native';

import * as welcome from '@/db/welcome';

// A phone with text of the normal size. Without this the text would be twice as large.
Dimensions.set({ window: { width: 360, height: 740, scale: 3, fontScale: 1 } });

// Every test starts with an empty database. Without this, all of them would begin with the
// welcome screens. The tests of those screens undo it.
beforeEach(() => {
  jest.spyOn(welcome, 'needsWelcome').mockResolvedValue(false);
});
