const { withAndroidManifest } = require('expo/config-plugins');

const PLAY_STORE = 'com.android.vending';

/**
 * `expo-camera` reads the code from a picture only when it can see the Play Store on the phone.
 * From Android 11 an app sees only the apps that it names here. Expo Go names many, so without
 * this line the difference shows only in an APK. It is not a permission.
 */
module.exports = function withVisiblePlayStore(config) {
  return withAndroidManifest(config, (manifest) => {
    const queries = (manifest.modResults.manifest.queries ??= [{}]);
    const packages = (queries[0].package ??= []);
    if (!packages.some(({ $ }) => $['android:name'] === PLAY_STORE)) {
      packages.push({ $: { 'android:name': PLAY_STORE } });
    }
    return manifest;
  });
};
