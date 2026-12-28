import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Spacing } from '@/constants/theme';
import { strings } from '@/i18n';

type BackupReminderProps = {
  isBusy: boolean;
  onSave: () => void;
  onPostpone: () => void;
};

/** Stands on Home when the last backup is too old. */
export function BackupReminder({ isBusy, onSave, onPostpone }: BackupReminderProps) {
  return (
    <Card title={strings.backup.remindTitle} hint={strings.backup.remindHint}>
      <View style={styles.buttons}>
        <Button
          label={strings.backup.save}
          variant="secondary"
          disabled={isBusy}
          onPress={onSave}
        />
        <Button
          label={strings.backup.later}
          variant="secondary"
          disabled={isBusy}
          onPress={onPostpone}
        />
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
