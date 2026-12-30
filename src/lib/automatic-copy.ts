import { Platform } from 'react-native';

/** Android 9 is the first one that can encrypt the copy, and the app allows no other copy. */
const FIRST_WITH_ENCRYPTION = 28;

/** Whether Android can keep a copy of the expenses. See plugins/with-encrypted-backup.js. */
export const canCopyAutomatically = () =>
  Platform.OS !== 'android' || Number(Platform.Version) >= FIRST_WITH_ENCRYPTION;
