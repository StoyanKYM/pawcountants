import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Radius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';

type FormScreenProps = {
  title: string;
  /** True while saving or deleting. */
  isBusy?: boolean;
  /** "Save", if left out. */
  saveLabel?: string;
  onSave: () => void;
  onClose: () => void;
  children: ReactNode;
};

/** A form that covers the whole screen, with Cancel and Save at the top. */
export function FormScreen({
  title,
  isBusy = false,
  saveLabel = strings.save,
  onSave,
  onClose,
  children,
}: FormScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  /** Not while saving, because then nobody would see whether it worked. */
  function close() {
    if (!isBusy) {
      onClose();
    }
  }

  return (
    <Modal animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
      <KeyboardAvoidingView
        behavior="padding"
        style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
        {/* Save is at the top, where the keyboard cannot cover it. */}
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <Pressable accessibilityRole="button" onPress={close} style={styles.cancel}>
            <Text style={[Typography.label, { color: theme.textSecondary }]}>{strings.cancel}</Text>
          </Pressable>
          {/* The frame sets it apart from the selected options, which are green as well. */}
          <View style={[styles.save, { borderColor: theme.accent }]}>
            <Button label={saveLabel} disabled={isBusy} onPress={onSave} />
          </View>
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + Spacing.large },
          ]}>
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={1.3}
            style={[Typography.display, { color: theme.accent }]}>
            {title}
          </Text>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: Spacing.medium,
    paddingVertical: Spacing.small,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cancel: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: Spacing.medium,
  },
  save: {
    padding: 3,
    borderWidth: 2,
    borderRadius: Radius.pill,
  },
  content: {
    padding: Spacing.medium,
    gap: Spacing.large,
  },
});
