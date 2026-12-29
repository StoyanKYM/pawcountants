import { getConfig } from 'expo/config';

const { android } = getConfig(process.cwd()).exp;

test('Android knows the app by this id for ever, so it never changes', () => {
  expect(android?.package).toBe('io.github.stoyankym.pawcountants');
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
