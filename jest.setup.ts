import * as welcome from '@/db/welcome';

// Every test starts with an empty database. Without this, all of them would begin with the
// welcome screens. The tests of those screens undo it.
beforeEach(() => {
  jest.spyOn(welcome, 'needsWelcome').mockResolvedValue(false);
});
