const preset = require('jest-expo/android/jest-preset');

// On the phone the code goes through React Compiler (see app.json), so the tests must run it too.
for (const transformer of Object.values(preset.transform)) {
  if (transformer[1].caller) {
    transformer[1].caller.supportsReactCompiler = true;
  }
}

/** @type {import('jest').Config} */
module.exports = {
  ...preset,
  setupFilesAfterEnv: [...(preset.setupFilesAfterEnv ?? []), '<rootDir>/jest.setup.ts'],
  modulePathIgnorePatterns: ['<rootDir>/dist/'],
  // The very first run also compiles everything, which takes longer than the usual 5 seconds.
  testTimeout: 30_000,
};
