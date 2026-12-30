import { useSQLiteContext } from 'expo-sqlite';
import { Alert, StyleSheet, Text } from 'react-native';

import { Dialog, DialogButton } from '@/components/dialog';
import { useRestart } from '@/components/restart-provider';
import { Spacing, Typography } from '@/constants/theme';
import { countInBackup, restoreBackup, type Backup } from '@/db/backup';
import { loadLanguage } from '@/db/language';
import { useFormAction } from '@/hooks/use-form-action';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';
import { formatDate } from '@/lib/dates';

type RestoreDialogProps = {
  backup: Backup;
  /** How many expenses the app has now. They will be gone. */
  replaced: number;
  onClose: () => void;
};

const text = strings.backup;

/** Says what will be replaced with what, and does it only after a yes. */
export function RestoreDialog({ backup, replaced, onClose }: RestoreDialogProps) {
  const theme = useTheme();
  const db = useSQLiteContext();
  const restart = useRestart();
  const { isBusy, run } = useFormAction(onClose);

  const count = countInBackup(backup);

  async function restore() {
    await restoreBackup(db, backup);
    await loadLanguage(db);
    restart();
    Alert.alert(text.restored, text.restoredDetails(count));
  }

  return (
    // Not while restoring, because then nobody would see whether it worked.
    <Dialog
      title={text.question}
      onClose={() => !isBusy && onClose()}
      buttons={
        <>
          <DialogButton
            label={strings.cancel}
            color={theme.textSecondary}
            disabled={isBusy}
            onPress={onClose}
          />
          <DialogButton
            label={text.replace}
            color={theme.danger}
            disabled={isBusy}
            onPress={() => run(restore, text.restoreFailed)}
          />
        </>
      }>
      <Text style={[Typography.body, { color: theme.text }]}>
        {text.found(formatDate(backup.date), count)}
      </Text>
      <Text style={[Typography.body, styles.warning, { color: theme.textSecondary }]}>
        {text.warning(replaced)}
      </Text>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  warning: {
    marginTop: Spacing.small,
  },
});
