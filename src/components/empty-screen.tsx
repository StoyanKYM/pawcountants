import type { ComponentProps } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Mascot } from '@/components/mascot';
import { Sky } from '@/components/sky';
import { Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Action = { label: string; onPress: () => void };

type EmptyScreenProps = {
  mascot: ComponentProps<typeof Mascot>['name'];
  heading: string;
  description: string;
  /** The main thing to do from here. */
  action?: Action;
  otherAction?: Action;
};

/** A screen with only a message. A mascot under the sky brings it. */
export function EmptyScreen({
  mascot,
  heading,
  description,
  action,
  otherAction,
}: EmptyScreenProps) {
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
        {action && <Button label={action.label} onPress={action.onPress} />}
        {otherAction && (
          <Button label={otherAction.label} variant="secondary" onPress={otherAction.onPress} />
        )}
        <Mascot name={mascot} height={action ? 240 : 300} />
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
