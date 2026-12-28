import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ComponentProps, ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Mascot } from '@/components/mascot';
import { Sky } from '@/components/sky';
import { Radius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Point = { icon: SymbolViewProps['name']; title: string; details: string };

type WelcomePageProps = {
  mascots: ComponentProps<typeof Mascot>['name'][];
  heading: string;
  description: string;
  points: Point[];
  /** Stands between the description and the points. */
  children?: ReactNode;
  /** The buttons. They stay in view while the rest scrolls. */
  actions: ReactNode;
};

/** One of the screens for a new user: mascots under the sky, and a few short points. */
export function WelcomePage({
  mascots,
  heading,
  description,
  points,
  children,
  actions,
}: WelcomePageProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      {/* Keeps the text away from the clock of the phone when it scrolls. */}
      <View style={{ height: insets.top, backgroundColor: theme.sky[0] }} />
      <ScrollView style={styles.scroll}>
        <Sky style={styles.sky}>
          {mascots.map((name) => (
            <Mascot key={name} name={name} height={128} />
          ))}
        </Sky>
        <View style={[styles.sheet, { backgroundColor: theme.background }]}>
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={1.3}
            style={[Typography.title, { color: theme.text }]}>
            {heading}
          </Text>
          <Text style={[Typography.body, { color: theme.text }]}>{description}</Text>
          {children}
          {points.map(({ icon, title, details }) => (
            <View key={title} accessible style={styles.point}>
              <View style={[styles.icon, { backgroundColor: theme.highlight }]}>
                <SymbolView name={icon} tintColor={theme.text} size={24} />
              </View>
              <View style={styles.text}>
                <Text style={[Typography.label, { color: theme.text }]}>{title}</Text>
                <Text style={[Typography.small, { color: theme.textSecondary }]}>{details}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={[styles.actions, { paddingBottom: insets.bottom + Spacing.medium }]}>
        {actions}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  sky: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingTop: Spacing.large,
    // The sheet covers this much of the sky, so the mascots stand on its edge.
    paddingBottom: Radius.sheet - 6,
  },
  sheet: {
    marginTop: -Radius.sheet,
    padding: Spacing.large,
    gap: Spacing.medium,
    borderTopLeftRadius: Radius.sheet,
    borderTopRightRadius: Radius.sheet,
  },
  point: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.medium,
  },
  icon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
  },
  text: {
    flex: 1,
  },
  actions: {
    paddingHorizontal: Spacing.large,
    paddingTop: Spacing.medium,
    gap: Spacing.small,
  },
});
