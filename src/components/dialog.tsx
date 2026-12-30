import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type DialogProps = {
  title: string;
  /** Runs when the user presses the phone's back button. */
  onClose: () => void;
  /** Each one is a DialogButton. They stay in sight below the content. */
  buttons: ReactNode;
  children: ReactNode;
};

/** A small window over the screen. When it is too long for the phone, its content scrolls. */
export function Dialog({ title, onClose, buttons, children }: DialogProps) {
  const theme = useTheme();

  return (
    <Modal
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {/* Without "handled" the first tap would only close the keyboard. */}
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
            <Text
              accessibilityRole="header"
              style={[Typography.heading, styles.title, { color: theme.text }]}>
              {title}
            </Text>
            {children}
          </ScrollView>
          <View style={styles.buttons}>{buttons}</View>
        </View>
      </View>
    </Modal>
  );
}

type DialogButtonProps = {
  label: string;
  color: string;
  disabled?: boolean;
  onPress: () => void;
};

export function DialogButton({ label, color, disabled = false, onPress }: DialogButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, disabled && styles.disabled]}>
      <Text style={[Typography.label, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    // Near the top, so the keyboard never covers the dialog.
    paddingTop: '20%',
    paddingBottom: Spacing.large,
    paddingHorizontal: Spacing.large,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  card: {
    // Lets the content get shorter on a small screen, so the buttons stay visible.
    flexShrink: 1,
    width: '100%',
    maxWidth: 420,
    paddingVertical: Spacing.small,
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  content: {
    paddingTop: Spacing.medium,
    paddingHorizontal: Spacing.large,
  },
  title: {
    marginBottom: Spacing.medium,
  },
  buttons: {
    flexDirection: 'row',
    // On a narrow phone, or with large text, they take two lines.
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    marginTop: Spacing.small,
    paddingHorizontal: Spacing.large,
  },
  button: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: Spacing.medium,
  },
  disabled: {
    opacity: 0.4,
  },
});
