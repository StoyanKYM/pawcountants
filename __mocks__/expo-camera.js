/** The camera belongs to the phone, so the tests decide what it sees and whether it is allowed. */
const { createElement, useEffect, useState } = require('react');
const { View } = require('react-native');

/** The camera on the screen, or null while it is off. */
let current = null;
let permission;
let isFailing = false;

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

function CameraView(props) {
  useEffect(() => {
    current = props;
    return () => {
      current = null;
    };
  });
  return createElement(View, { testID: 'camera' });
}

setCameraPermission({ granted: true, canAskAgain: true });

module.exports = {
  CameraView,
  useCameraPermissions,
  setCameraPermission,
  failNextPermission,
  getCamera: () => current,
};
