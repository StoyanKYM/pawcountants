import { createContext, use, useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** The fields with an error. A form keeps them here, so that it can show the first one. */
export const FieldsWithError = createContext<Set<ComponentRef<typeof View>> | null>(null);

type FieldProps = {
  label: string;
  /** What is wrong with the value. Stands above it, where the keyboard cannot cover it. */
  error?: string;
  children: ReactNode;
};

/** One part of a form: a label, and below it whatever the user fills in or chooses. */
export function Field({ label, error, children }: FieldProps) {
  const theme = useTheme();
  const field = useRef<ComponentRef<typeof View>>(null);
  const fieldsWithError = use(FieldsWithError);

  useEffect(() => {
    const view = field.current;
    if (error && view && fieldsWithError) {
      fieldsWithError.add(view);
      return () => {
        fieldsWithError.delete(view);
      };
    }
  }, [error, fieldsWithError]);

  return (
    <View ref={field} style={styles.field}>
      <Text style={[Typography.smallLabel, { color: theme.text }]}>{label}</Text>
      {error && (
        <Text accessibilityLiveRegion="polite" style={[Typography.small, { color: theme.danger }]}>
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
