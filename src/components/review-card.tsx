import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Spacing } from '@/constants/theme';
import { strings } from '@/i18n';

type ReviewCardProps = {
  onOpen: () => void;
  onPostpone: () => void;
};

/** Stands on Home when nothing else waits, and asks for a comment in Google Play. */
export function ReviewCard({ onOpen, onPostpone }: ReviewCardProps) {
  return (
    <Card title={strings.review.title} hint={strings.review.hint}>
      <View style={styles.buttons}>
        <Button label={strings.review.open} variant="secondary" onPress={onOpen} />
        <Button label={strings.review.later} variant="secondary" onPress={onPostpone} />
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
