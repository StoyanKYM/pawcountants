import { useSQLiteContext } from 'expo-sqlite';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Dialog, DialogButton, DialogButtons } from '@/components/dialog';
import { Spacing, Typography } from '@/constants/theme';
import { getCategories } from '@/db/categories';
import { getExpenses } from '@/db/expenses';
import { getRecurring } from '@/db/recurring';
import { useFormAction } from '@/hooks/use-form-action';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';
import { getDocument } from '@/lib/document';
import { makeReportFile, openShareMenu, type ReportFormat } from '@/lib/share';

type ShareDialogProps = {
  /** "2026" for a year, "2026-12" for a month. */
  period: string;
  onClose: () => void;
};

const text = strings.share;

/** Asks for the kind of file, makes it and opens the share menu of the phone. */
export function ShareDialog({ period, onClose }: ShareDialogProps) {
  const theme = useTheme();
  const db = useSQLiteContext();
  const { isBusy, run } = useFormAction(onClose);

  async function share(format: ReportFormat, isOpen: () => boolean) {
    const document = getDocument({
      period,
      expenses: await getExpenses(db, period),
      categories: await getCategories(db),
      recurring: await getRecurring(db),
    });
    const file = await makeReportFile(document, `Smart-Reports-${period}`, format);
    // The user can press Cancel while the file is being made.
    if (isOpen()) {
      await openShareMenu(file, format);
    }
  }

  return (
    <Dialog title={text.title} onClose={onClose}>
      <Text
        accessibilityLiveRegion="polite"
        style={[Typography.body, { color: theme.textSecondary }]}>
        {isBusy ? text.preparing : text.description}
      </Text>
      <View style={styles.formats}>
        <Button
          label={text.pdf}
          variant="secondary"
          disabled={isBusy}
          onPress={() => run((isOpen) => share('pdf', isOpen), text.failed)}
        />
        <Button
          label={text.docx}
          variant="secondary"
          disabled={isBusy}
          onPress={() => run((isOpen) => share('docx', isOpen), text.failed)}
        />
      </View>
      <DialogButtons>
        <DialogButton label={strings.cancel} color={theme.textSecondary} onPress={onClose} />
      </DialogButtons>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  formats: {
    marginTop: Spacing.medium,
    gap: Spacing.small,
  },
});
