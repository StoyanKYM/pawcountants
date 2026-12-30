import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Dialog, DialogButton } from '@/components/dialog';
import { Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';

type DeleteButtonProps = {
  label: string;
  /** The question, for example "Delete Barber?". */
  question: string;
  /** What exactly will be lost. */
  warning: string;
  disabled: boolean;
  onDelete: () => void;
};

/** Stands at the end of a form, and asks before it deletes. */
export function DeleteButton({ label, question, warning, disabled, onDelete }: DeleteButtonProps) {
  const theme = useTheme();
  const [isAsking, setIsAsking] = useState(false);

  return (
    <View style={styles.container}>
      <Button
        label={label}
        variant="danger"
        disabled={disabled}
        onPress={() => setIsAsking(true)}
      />
      {isAsking && (
        <Dialog
          title={question}
          onClose={() => setIsAsking(false)}
          buttons={
            <>
              <DialogButton
                label={strings.cancel}
                color={theme.textSecondary}
                onPress={() => setIsAsking(false)}
              />
              <DialogButton
                label={strings.delete}
                color={theme.danger}
                onPress={() => {
                  setIsAsking(false);
                  onDelete();
                }}
              />
            </>
          }>
          <Text style={[Typography.body, { color: theme.textSecondary }]}>{warning}</Text>
        </Dialog>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Apart from the rest of the form, so that nobody taps it by mistake.
  container: {
    marginTop: Spacing.large,
  },
});
