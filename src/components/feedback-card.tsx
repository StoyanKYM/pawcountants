import Constants from 'expo-constants';
import { Platform, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { CONTACT_EMAIL, NEW_ISSUE_URL } from '@/constants/links';
import { Spacing } from '@/constants/theme';
import { strings } from '@/i18n';
import { openLink } from '@/lib/open-link';

/** An email with only the versions in it, where the user sees them and can delete them. */
function getMailLink() {
  const android = Platform.OS === 'android' ? `, Android ${Platform.constants.Release}` : '';
  const body = `\r\n\r\nPawcountants ${Constants.expoConfig?.version}${android}`;

  return (
    `mailto:${CONTACT_EMAIL}` +
    `?subject=${encodeURIComponent(strings.feedback.subject)}&body=${encodeURIComponent(body)}`
  );
}

/** Opens the email app or the browser. The user sends the message from there. */
export function FeedbackCard() {
  const text = strings.feedback;

  return (
    <Card title={text.title} hint={text.hint}>
      <View style={styles.buttons}>
        <Button
          label={text.email}
          variant="secondary"
          onPress={() => openLink(getMailLink(), CONTACT_EMAIL)}
        />
        <Button label={text.github} variant="secondary" onPress={() => openLink(NEW_ISSUE_URL)} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  buttons: {
    marginTop: Spacing.small,
    gap: Spacing.small,
  },
});
