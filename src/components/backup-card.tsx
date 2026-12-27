import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { RestoreDialog } from '@/components/restore-dialog';
import { Spacing } from '@/constants/theme';
import { useBackup } from '@/hooks/use-backup';
import { strings } from '@/i18n';

/** Saves everything in the app to a file, or brings it back from one. */
export function BackupCard() {
  const { isBusy, picked, save, pick, leave } = useBackup();

  return (
    <Card title={strings.backup.title} hint={strings.backup.hint}>
      <View style={styles.buttons}>
        <Button label={strings.backup.save} variant="secondary" disabled={isBusy} onPress={save} />
        <Button
          label={strings.backup.restore}
          variant="secondary"
          disabled={isBusy}
          onPress={pick}
        />
      </View>
      {picked && <RestoreDialog {...picked} onClose={leave} />}
    </Card>
  );
}

const styles = StyleSheet.create({
  buttons: {
    marginTop: Spacing.small,
    gap: Spacing.small,
  },
});
