import { Alert } from 'react-native';

import { toDateText } from '@/lib/dates';

let lastErrorDay = '';

/** After an error nobody wants to be asked for a comment. */
export function rememberError() {
  lastErrorDay = toDateText(new Date());
}

export const hadErrorOn = (day: string) => lastErrorDay === day;

/** Tells the user that something did not work. */
export function showError(...message: Parameters<typeof Alert.alert>) {
  rememberError();
  Alert.alert(...message);
}
