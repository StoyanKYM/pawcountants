import type { ErrorBoundaryProps } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';
import { rememberError } from '@/lib/errors';

/** Takes the place of the app after an error that would otherwise close it. */
export function ErrorScreen({ error, retry }: ErrorBoundaryProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  useEffect(rememberError, []);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={1.3}
          style={[Typography.display, { color: theme.text }]}>
          {strings.error.title}
        </Text>
        <Text style={[Typography.body, { color: theme.text }]}>{strings.error.description}</Text>
        <Button label={strings.error.retry} onPress={retry} />
        <Text selectable style={[Typography.small, { color: theme.textSecondary }]}>
          {strings.error.details(error.message)}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.large,
    gap: Spacing.large,
  },
});
