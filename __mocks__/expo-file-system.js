/** Keeps the files of the phone in memory, by address. */
const files = new Map();

class File {
  constructor(directory, name) {
    this.name = name;
    this.uri = `${directory}/${name}`;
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
}

module.exports = { File, Paths: { cache: 'file:///cache' }, files };
