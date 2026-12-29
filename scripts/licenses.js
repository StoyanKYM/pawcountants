/**
 * Writes src/constants/licenses.json, the list behind Settings → About the app → Licenses.
 * Run it with `npm run licenses` after a package is added, updated or removed.
 *
 * It builds the Android app and takes only the packages whose code is really inside. The libraries
 * that come through Gradle are not in node_modules, so they stand in android-licenses.json.
 */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const android = require('./android-licenses.json');

const root = process.cwd();
const read = (...parts) => fs.readFileSync(path.join(...parts), 'utf8');

/** Runs a command of the project without a shell, so it works the same on Windows. */
function run(script, args) {
  const file = path.join(root, 'node_modules', script);
  return execFileSync(process.execPath, [file, ...args], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 1e8,
  });
}

/** The folders of all packages in the JavaScript of the app, taken from its source map. */
function getBundledFolders() {
  const output = fs.mkdtempSync(path.join(os.tmpdir(), 'licenses-'));
  run('expo/bin/cli', ['export', '--platform', 'android', '--source-maps', '--output-dir', output]);

  const map = fs
    .readdirSync(output, { recursive: true })
    .find((file) => String(file).endsWith('.map'));
  const { sources } = JSON.parse(read(output, String(map)));
  fs.rmSync(output, { recursive: true });

  return sources
    .map((source) => source.replace(/\\/g, '/'))
    .map((source) => source.match(/^\/?(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//)?.[1])
    .filter(Boolean);
}

/** The folders of all packages with code for Android. */
function getNativeFolders() {
  const cli = 'expo-modules-autolinking/bin/expo-modules-autolinking.js';
  const options = ['--platform', 'android', '--json'];
  const { modules } = JSON.parse(run(cli, ['resolve', ...options]));
  const { dependencies } = JSON.parse(run(cli, ['react-native-config', ...options]));
  const names = [...modules.map((module) => module.packageName), ...Object.keys(dependencies)];

  return names
    .map((name) => path.dirname(require.resolve(`${name}/package.json`, { paths: [root] })))
    .map((folder) => path.relative(root, folder).replace(/\\/g, '/'));
}

/** One paragraph per line of the result. Phones break the lines themselves. */
function clean(text) {
  return text
    .replace(/\r/g, '')
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}

/** Some packages carry no license file. Theirs is the one of the repository they come from. */
function getMissingText({ name, author, repository }) {
  const from = JSON.stringify(repository);
  if (from.includes('expo/expo')) {
    return read(root, 'node_modules/expo/LICENSE');
  }
  if (from.includes('react-native.git')) {
    return read(root, 'node_modules/react-native/LICENSE');
  }
  const holder = author?.name ?? author;
  if (!holder) {
    throw new Error(`No license text for ${name}`);
  }
  const [, terms] = read(root, 'node_modules/react/LICENSE').split(/Copyright.*\n/);
  return `MIT License\n\nCopyright (c) ${String(holder).replace(/ <.*/, '')}\n${terms}`;
}

function getPackage(folder) {
  const about = JSON.parse(read(root, folder, 'package.json'));
  const files = fs
    .readdirSync(path.join(root, folder))
    .filter((file) => /^(licen[sc]e|notice|copying)/i.test(file))
    .sort();
  const text = files.map((file) => read(root, folder, file)).join('\n\n');
  if (!text && about.license !== 'MIT') {
    throw new Error(`No license text for ${about.name}`);
  }
  return { name: about.name, license: about.license, text: text || getMissingText(about) };
}

const folders = new Set([...getBundledFolders(), ...getNativeFolders()]);
const packages = new Map([...folders].map(getPackage).map((item) => [item.name, item]));

// The additions are written for GitHub, so the marks of Markdown go away.
const additions = read(root, 'LICENSE-ADDITIONS.md')
  .replace(/^#+ |^> ?|\*\*|`/gm, '')
  .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
const own = {
  name: 'Pawcountants',
  license: 'GPL-3.0',
  text: `${additions}\n\n${read(root, 'LICENSE')}`,
};
const libraries = android.libraries.map(({ name, license, notice = '', text }) => ({
  name,
  license,
  text: text ?? `${notice}\n\n${android.apache}`,
}));
const others = [...packages.values(), ...libraries].sort((a, b) =>
  a.name.replace('@', '').localeCompare(b.name.replace('@', ''), 'en', { sensitivity: 'base' })
);

// Many packages share a text, so every text is kept once.
const texts = [];
const list = [own, ...others].map(({ name, license, text }) => {
  const cleaned = clean(text);
  if (!texts.includes(cleaned)) {
    texts.push(cleaned);
  }
  return { name, license, text: texts.indexOf(cleaned) };
});

const target = path.join(root, 'src/constants/licenses.json');
fs.writeFileSync(target, `${JSON.stringify({ list, texts }, null, 2)}\n`);
console.log(`${list.length} names, ${texts.length} texts`);
