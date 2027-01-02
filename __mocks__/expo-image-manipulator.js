const { files } = require('./expo-file-system');

/** Which part of the picture is in which file. */
const parts = new Map();
/** Pictures that are open now. Each one takes memory on the phone. */
const open = new Set();
let count = 0;

function getImage(part) {
  const image = {
    width: part?.width ?? 3000,
    height: part?.height ?? 4000,
    saveAsync: jest.fn(async () => {
      count += 1;
      const uri = `file:///cache/ImageManipulator/${count}.jpg`;
      files.set(uri, 'JPEG');
      parts.set(uri, part);
      return { uri };
    }),
    release: () => open.delete(image),
  };
  open.add(image);
  return image;
}

const manipulate = jest.fn(() => {
  let part;
  const work = {
    crop(rect) {
      part = rect;
      return work;
    },
    renderAsync: async () => getImage(part),
    release: () => open.delete(work),
  };
  open.add(work);
  return work;
});

module.exports = {
  ImageManipulator: { manipulate },
  SaveFormat: { JPEG: 'jpeg', PNG: 'png' },
  parts,
  open,
};
