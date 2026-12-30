import { Linking } from 'react-native';

import { strings } from '@/i18n';
import { showError } from '@/lib/errors';

/** Opens the browser or the email app. When the phone has none, it shows the address instead. */
export function openLink(link: string, address = link) {
  Linking.openURL(link).catch(() => showError(strings.openFailed, address));
}
