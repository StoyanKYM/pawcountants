import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type DialogProps = {
  title: string;
  /** Runs when the user presses the phone's back button. */
  onClose: () => void;
  children: ReactNode;
};

/** A small window over the screen. Its last child should be DialogButtons. */
export function Dialog({ title, onClose, children }: DialogProps) {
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
          <Text
            accessibilityRole="header"
            style={[Typography.heading, styles.title, { color: theme.text }]}>
            {title}
          </Text>
          {children}
        </View>
      </View>
    </Modal>
  );
}

/** The row of buttons at the bottom of a dialog. */
export function DialogButtons({ children }: { children: ReactNode }) {
  return <View style={styles.buttons}>{children}</View>;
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
    // On a small screen a long list inside gets shorter, so the buttons stay visible.
    flexShrink: 1,
    width: '100%',
    maxWidth: 420,
    padding: Spacing.large,
    paddingBottom: Spacing.small,
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  title: {
    marginBottom: Spacing.medium,
  },
  buttons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: Spacing.small,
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
