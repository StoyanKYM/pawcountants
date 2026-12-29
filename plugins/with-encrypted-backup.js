const fs = require('node:fs');
const path = require('node:path');

const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const RULES = ['backup_rules', 'data_extraction_rules'];

/**
 * Lets Android keep a copy of the database in the Google account of the user, but only a copy that
 * the screen lock of the phone encrypts. The rules are in the folder `backup`.
 */
module.exports = function withEncryptedBackup(config) {
  config = withDangerousMod(config, [
    'android',
    (project) => {
      const { projectRoot, platformProjectRoot } = project.modRequest;
      const folder = path.join(platformProjectRoot, 'app/src/main/res/xml');
      fs.mkdirSync(folder, { recursive: true });
      for (const name of RULES) {
        const file = `${name}.xml`;
        fs.copyFileSync(path.join(projectRoot, 'plugins/backup', file), path.join(folder, file));
      }
      return project;
    },
  ]);

  return withAndroidManifest(config, (manifest) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest.modResults);
    app.$['android:fullBackupContent'] = '@xml/backup_rules';
    app.$['android:dataExtractionRules'] = '@xml/data_extraction_rules';
    return manifest;
  });
};
