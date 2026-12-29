import { Alert, Linking } from 'react-native';

import { strings } from '@/i18n';

/** Opens the browser or the email app. When the phone has none, it shows the address instead. */
export function openLink(link: string, address = link) {
  Linking.openURL(link).catch(() => Alert.alert(strings.openFailed, address));
}
