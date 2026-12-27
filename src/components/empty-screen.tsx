import type { ComponentProps } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Mascot } from '@/components/mascot';
import { Sky } from '@/components/sky';
import { Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type EmptyScreenProps = {
  mascot: ComponentProps<typeof Mascot>['name'];
  heading: string;
  description: string;
};

/** Placeholder for a screen whose feature is not built yet. */
export function EmptyScreen({ mascot, heading, description }: EmptyScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Sky style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + Spacing.large }]}>
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={1.3}
          style={[Typography.display, styles.text, { color: theme.text }]}>
          {heading}
        </Text>
        <Text style={[Typography.body, styles.text, { color: theme.text }]}>{description}</Text>
        <Mascot name={mascot} height={300} />
      </ScrollView>
    </Sky>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.large,
    gap: Spacing.medium,
  },
  text: {
    maxWidth: 320,
    textAlign: 'center',
  },
});
