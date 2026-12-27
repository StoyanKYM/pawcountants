import type { ReactNode } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type FieldProps = {
  label: string;
  /** What is wrong with the value. Stands above it, where the keyboard cannot cover it. */
  error?: string;
  children: ReactNode;
};

/** One part of a form: a label, and below it whatever the user fills in or chooses. */
export function Field({ label, error, children }: FieldProps) {
  const theme = useTheme();

  return (
    <View style={styles.field}>
      <Text style={[Typography.smallLabel, { color: theme.text }]}>{label}</Text>
      {error && (
        <Text
          accessibilityLiveRegion="polite"
          style={[Typography.small, { color: theme.danger }]}>
          {error}
        </Text>
      )}
      {children}
    </View>
  );
}

type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  error?: string;
  /** Bigger text, for the most important field. */
  isLarge?: boolean;
};

export function TextField({ label, error, isLarge = false, ...input }: TextFieldProps) {
  const theme = useTheme();

  return (
    <Field label={label} error={error}>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.textSecondary}
        {...input}
        style={[
          Typography.body,
          styles.input,
          { color: theme.text, backgroundColor: theme.card, borderColor: theme.fieldBorder },
          isLarge && styles.large,
        ]}
      />
    </Field>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: Spacing.small,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: Spacing.medium,
    borderWidth: 1,
    borderRadius: Radius.field,
    // The line height would push the typed text off center on Android.
    lineHeight: undefined,
  },
  large: {
    minHeight: 64,
    fontFamily: Typography.heading.fontFamily,
    fontSize: 28,
  },
});
