import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type CardProps = {
  title: string;
  hint?: string;
  children: ReactNode;
};

/** A titled box that keeps things about one subject together. */
export function Card({ title, hint, children }: CardProps) {
  const theme = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <Text accessibilityRole="header" style={[Typography.heading, { color: theme.text }]}>
        {title}
      </Text>
      {hint && (
        <Text style={[Typography.small, styles.hint, { color: theme.textSecondary }]}>{hint}</Text>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.medium,
    borderWidth: 1,
    borderRadius: Radius.card,
  },
  hint: {
    marginTop: 4,
    marginBottom: Spacing.small,
  },
});
