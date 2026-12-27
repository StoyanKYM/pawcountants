/** Keeps the files of the phone in memory, by address. */
const files = new Map();
/** The address of the file that the user will choose, or null to go back without one. */
let choice = null;

/** What the user does the next time the app asks for a file. */
function chooseFile(uri) {
  choice = uri;
}

class File {
  static async pickFileAsync() {
    return choice === null
      ? { result: null, canceled: true }
      : { result: new File(choice), canceled: false };
  }

  constructor(...path) {
    this.uri = path.join('/');
    this.name = this.uri.split('/').at(-1);
  }

  get size() {
    return files.get(this.uri)?.length ?? 0;
  }

  create({ overwrite = false } = {}) {
    if (files.has(this.uri) && !overwrite) {
      throw new Error('The file already exists.');
    }
    files.set(this.uri, new Uint8Array());
  }

  async write(content, { encoding } = {}) {
    files.set(this.uri, encoding === 'base64' ? Buffer.from(content, 'base64') : content);
  }

  async text() {
    if (!files.has(this.uri)) {
      throw new Error('The file does not exist.');
    }
    return files.get(this.uri);
  }
}

module.exports = { File, Paths: { cache: 'file:///cache' }, files, chooseFile };
