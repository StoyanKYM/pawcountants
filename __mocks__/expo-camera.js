/** The camera belongs to the phone, so the tests decide what it sees and whether it is allowed. */
const { createElement, useEffect, useImperativeHandle, useState } = require('react');
const { View } = require('react-native');

const { files } = require('./expo-file-system');
const { parts } = require('./expo-image-manipulator');

/** The camera on the screen, or null while it is off. */
let current = null;
let permission;
let isFailing = false;

/** The phone keeps a picture here, under a random name. */
const picture = 'file:///cache/Camera/7c9e6679.jpg';
const takePictureAsync = jest.fn();
const scanFromURLAsync = jest.fn();

/**
 * What the phone finds in the next pictures: the texts of the QR codes. `small` is a code that it
 * finds only in the part of the picture that holds it, with its place.
 */
function setPicture(...codes) {
  const small = codes.filter((code) => typeof code === 'object');
  const big = codes.filter((code) => typeof code === 'string');
  takePictureAsync.mockReset().mockImplementation(async () => {
    files.set(picture, 'JPEG');
    return { uri: picture, width: 3000, height: 4000, format: 'jpg' };
  });
  scanFromURLAsync.mockReset().mockImplementation(async (uri) => {
    if (!files.has(uri)) {
      throw new Error('The picture does not exist.');
    }
    const part = parts.get(uri);
    const seen = part
      ? small.filter(
          ({ x, y, size }) =>
            x >= part.originX &&
            y >= part.originY &&
            x + size <= part.originX + part.width &&
            y + size <= part.originY + part.height
        )
      : [];
    return [...big, ...seen.map(({ code }) => code)].map((data) => ({ type: 'qr', data }));
  });
}

/** What the phone answers now, and what the user will answer when the app asks. */
function setCameraPermission(now, answer = now) {
  permission = { now, answer };
}

/** The next question to the phone ends with an error. */
function failNextPermission() {
  isFailing = true;
}

function useCameraPermissions() {
  const [response, setResponse] = useState(null);
  const [check] = useState(() => async () => {
    if (isFailing) {
      isFailing = false;
      throw new Error('The phone did not answer.');
    }
    setResponse(permission.now);
  });

  useEffect(() => {
    check();
  }, [check]);

  const ask = async () => {
    permission.now = permission.answer;
    await check();
  };
  return [response, ask, check];
}

function CameraView({ ref, ...props }) {
  useImperativeHandle(ref, () => ({ takePictureAsync }), []);
  useEffect(() => {
    current = props;
    return () => {
      current = null;
    };
  });
  return createElement(View, { testID: 'camera' });
}

setCameraPermission({ granted: true, canAskAgain: true });
setPicture();

module.exports = {
  CameraView,
  useCameraPermissions,
  scanFromURLAsync,
  takePictureAsync,
  setPicture,
  setCameraPermission,
  failNextPermission,
  getCamera: () => current,
};
