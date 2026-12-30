import { useWindowDimensions } from 'react-native';

/** Whether the text of the phone is so large that things need to stand below each other. */
export const useLargeText = () => useWindowDimensions().fontScale > 1.3;
