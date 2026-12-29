import Constants from 'expo-constants';
import { Platform, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { CONTACT_EMAIL } from '@/constants/links';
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

/** Opens the email app. The user sends the message from there. */
export function FeedbackCard() {
  const text = strings.feedback;

  return (
    <Card title={text.title} hint={text.hint}>
      <View style={styles.button}>
        <Button
          label={text.email}
          variant="secondary"
          onPress={() => openLink(getMailLink(), CONTACT_EMAIL)}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  button: {
    marginTop: Spacing.small,
  },
});
