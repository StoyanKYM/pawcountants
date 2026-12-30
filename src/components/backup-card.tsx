import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { RestoreDialog } from '@/components/restore-dialog';
import { Spacing, Typography } from '@/constants/theme';
import { useBackup } from '@/hooks/use-backup';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';
import { canCopyAutomatically } from '@/lib/automatic-copy';
import { formatDate } from '@/lib/dates';

/** Saves everything in the app to a file, or brings it back from one. */
export function BackupCard() {
  const theme = useTheme();
  const { isBusy, last, picked, save, pick, leave } = useBackup();

  function getLast() {
    if (last === undefined) {
      return ' '; // Keeps the place, so that nothing below moves.
    }
    return last === null ? strings.backup.never : strings.backup.last(formatDate(last));
  }

  return (
    <Card title={strings.backup.title} hint={strings.backup.hint}>
      <Text testID="lastBackup" style={[Typography.smallLabel, { color: theme.text }]}>
        {getLast()}
      </Text>
      <View style={styles.buttons}>
        <Button label={strings.backup.save} variant="secondary" disabled={isBusy} onPress={save} />
        <Button
          label={strings.backup.restore}
          variant="secondary"
          disabled={isBusy}
          onPress={pick}
        />
      </View>
      {canCopyAutomatically() && (
        <Text style={[Typography.small, styles.auto, { color: theme.textSecondary }]}>
          {strings.backup.auto}
        </Text>
      )}
      {picked && <RestoreDialog {...picked} onClose={leave} />}
    </Card>
  );
}

const styles = StyleSheet.create({
  buttons: {
    marginTop: Spacing.small,
    gap: Spacing.small,
  },
  auto: {
    marginTop: Spacing.medium,
  },
});
