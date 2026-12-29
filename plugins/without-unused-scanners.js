const { AndroidConfig, withAndroidManifest, withGradleProperties } = require('expo/config-plugins');

const DOCUMENT_SCANNER = 'expo.camera.document-scanner-enabled';
const MODULES_TO_DOWNLOAD = 'com.google.mlkit.vision.DEPENDENCIES';

/**
 * expo-camera brings two scanners of Google that the app does not use. This leaves out the one for
 * documents, and stops Google Play services from downloading the window of the other one.
 * The camera of the app and its own QR reader stay as they are.
 */
module.exports = function withoutUnusedScanners(config) {
  config = withGradleProperties(config, (properties) => {
    properties.modResults = properties.modResults.filter(({ key }) => key !== DOCUMENT_SCANNER);
    properties.modResults.push({ type: 'property', key: DOCUMENT_SCANNER, value: 'false' });
    return properties;
  });

  return withAndroidManifest(config, (manifest) => {
    manifest.modResults = AndroidConfig.Manifest.ensureToolsAvailable(manifest.modResults);
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest.modResults);
    app['meta-data'] = (app['meta-data'] ?? []).filter(
      ({ $ }) => $['android:name'] !== MODULES_TO_DOWNLOAD
    );
    app['meta-data'].push({ $: { 'android:name': MODULES_TO_DOWNLOAD, 'tools:node': 'remove' } });
    return manifest;
  });
};
