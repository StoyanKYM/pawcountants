import { Pressable, StyleSheet, Text } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ButtonProps = {
  label: string;
  /** Primary is for the main action on a screen, danger for deleting. */
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  onPress: () => void;
};

export function Button({ label, variant = 'primary', disabled = false, onPress }: ButtonProps) {
  const theme = useTheme();
  const isPrimary = variant === 'primary';
  const textColor = { primary: theme.onPrimary, secondary: theme.text, danger: theme.danger };

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isPrimary
          ? { backgroundColor: theme.primary, borderColor: theme.primary }
          : {
              backgroundColor: theme.card,
              borderColor: variant === 'danger' ? theme.danger : theme.fieldBorder,
            },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}>
      <Text style={[Typography.label, styles.label, { color: textColor[variant] }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.large,
    // For a long label that takes two lines on a narrow phone.
    paddingVertical: Spacing.small,
    borderWidth: 1,
    borderRadius: Radius.pill,
  },
  label: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.4,
  },
});
