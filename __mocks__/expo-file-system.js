/** Keeps the files of the phone in memory, by address. */
const files = new Map();
/** When a file was written, by address. A test can make one older. */
const times = new Map();
/** The address of the file that the user will choose, or null to go back without one. */
let choice = null;

/** What the user does the next time the app asks for a file. */
function chooseFile(uri) {
  choice = uri;
}

const join = (path) => path.map((part) => part.uri ?? part).join('/');

class File {
  static async pickFileAsync() {
    return choice === null
      ? { result: null, canceled: true }
      : { result: new File(choice), canceled: false };
  }

  constructor(...path) {
    this.uri = join(path);
    this.name = this.uri.split('/').at(-1);
  }

  get exists() {
    return files.has(this.uri);
  }

  get size() {
    return files.get(this.uri)?.length ?? 0;
  }

  get modificationTime() {
    return times.get(this.uri) ?? null;
  }

  create({ overwrite = false } = {}) {
    if (files.has(this.uri) && !overwrite) {
      throw new Error('The file already exists.');
    }
    files.set(this.uri, new Uint8Array());
    times.set(this.uri, Date.now());
  }

  async write(content, { encoding } = {}) {
    files.set(this.uri, encoding === 'base64' ? Buffer.from(content, 'base64') : content);
    times.set(this.uri, Date.now());
  }

  async text() {
    if (!files.has(this.uri)) {
      throw new Error('The file does not exist.');
    }
    return files.get(this.uri);
  }

  delete() {
    if (!files.delete(this.uri)) {
      throw new Error('The file does not exist.');
    }
  }
}

/** A folder exists while there is a file in it. */
class Directory {
  constructor(...path) {
    this.uri = join(path);
    this.name = this.uri.split('/').at(-1);
  }

  get exists() {
    return this.list().length > 0;
  }

  list() {
    const names = [...files.keys()]
      .filter((uri) => uri.startsWith(`${this.uri}/`))
      .map((uri) => uri.slice(this.uri.length + 1));
    const folders = new Set(
      names.filter((name) => name.includes('/')).map((name) => name.split('/')[0])
    );
    return [
      ...names.filter((name) => !name.includes('/')).map((name) => new File(this, name)),
      ...[...folders].map((name) => new Directory(this, name)),
    ];
  }

  delete() {
    const uris = [...files.keys()].filter((uri) => uri.startsWith(`${this.uri}/`));
    if (uris.length === 0) {
      throw new Error('The folder does not exist.');
    }
    uris.forEach((uri) => files.delete(uri));
  }
}

const Paths = { cache: new Directory('file:///cache') };

module.exports = { File, Directory, Paths, files, times, chooseFile };
