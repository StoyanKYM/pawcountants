import { getConfig } from 'expo/config';

import { REVIEW_URL } from '@/constants/links';

const { android, plugins } = getConfig(process.cwd()).exp;

const { readFileSync } = jest.requireActual<{
  readFileSync: (path: string, encoding: string) => string;
}>('fs');

test('Android knows the app by this id for ever, so it never changes', () => {
  expect(android?.package).toBe('io.github.stoyankym.pawcountants');
  expect(new URL(REVIEW_URL).searchParams.get('id')).toBe(android?.package);
});

test('the app asks for the camera and cannot use the internet', () => {
  expect(android?.permissions).toEqual(['android.permission.CAMERA']);
  expect(android?.blockedPermissions).toEqual(
    expect.arrayContaining([
      'android.permission.INTERNET',
      'android.permission.ACCESS_NETWORK_STATE',
      'android.permission.RECORD_AUDIO',
    ])
  );
});

test('Android copies only the database, and only when the screen lock encrypts the copy', () => {
  const read = (name: string) =>
    readFileSync(`plugins/backup/${name}.xml`, 'utf8').replace(/<!--.*-->/g, '');
  const older = read('backup_rules');
  const newer = read('data_extraction_rules');

  expect(android?.allowBackup).toBe(true);
  expect(plugins).toContain('./plugins/with-encrypted-backup');

  expect(newer).toContain('<cloud-backup disableIfNoEncryptionCapabilities="true">');
  expect(older.match(/<include/g)).toHaveLength(1);
  expect(older).toContain('requireFlags="clientSideEncryption"');
  for (const [include] of `${older}${newer}`.matchAll(/<include[^>]*>/g)) {
    expect(include).toContain('domain="file" path="SQLite"');
  }
});

test('only the build for Google Play asks for a comment there', () => {
  const { build } = JSON.parse(readFileSync('eas.json', 'utf8'));
  expect(build.production.env.EXPO_PUBLIC_GOOGLE_PLAY).toBe('1');
  expect(build.preview.env).not.toHaveProperty('EXPO_PUBLIC_GOOGLE_PLAY');
});

test('the app sees the Play Store, or a built app would never read a picture', () => {
  expect(plugins).toContain('./plugins/with-visible-play-store');
});
