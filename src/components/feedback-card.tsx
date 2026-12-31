import Constants from 'expo-constants';
import { Platform, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { canComment, CONTACT_EMAIL } from '@/constants/links';
import { Spacing } from '@/constants/theme';
import { useReviewLink } from '@/hooks/use-review';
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

/** Opens the email app or Google Play. The user writes and sends everything from there. */
export function FeedbackCard() {
  const text = strings.feedback;
  const openReview = useReviewLink();

  return (
    <Card title={text.title} hint={text.hint}>
      <View style={styles.buttons}>
        <Button
          label={text.email}
          variant="secondary"
          onPress={() => openLink(getMailLink(), CONTACT_EMAIL)}
        />
        {canComment() && <Button label={text.review} variant="secondary" onPress={openReview} />}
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
