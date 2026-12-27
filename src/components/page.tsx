import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Mascot } from '@/components/mascot';
import { Sky } from '@/components/sky';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type PageProps = {
  mascot: ComponentProps<typeof Mascot>['name'];
  /** Stands above the mascot, over the whole width. */
  top?: ReactNode;
  /** Stands under the sky, next to the mascot. */
  hero: ReactNode;
  children: ReactNode;
};

/** A screen with a mascot under the sky, and a calm page below for everything else. */
export function Page({ mascot, top, hero, children }: PageProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const space = top ? Spacing.small : Spacing.medium;

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <Sky style={[styles.sky, { paddingTop: insets.top + space }]}>
        {top}
        <View style={styles.hero}>
          <View style={styles.text}>{hero}</View>
          <Mascot name={mascot} height={130} />
        </View>
      </Sky>
      <View style={[styles.sheet, { backgroundColor: theme.background }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  sky: {
    paddingHorizontal: Spacing.large,
    // The sheet covers this much of the sky, so the mascot stands on its edge.
    paddingBottom: Radius.sheet - 6,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.small,
  },
  text: {
    flex: 1,
    alignSelf: 'center',
    paddingBottom: Spacing.small,
  },
  sheet: {
    flex: 1,
    marginTop: -Radius.sheet,
    borderTopLeftRadius: Radius.sheet,
    borderTopRightRadius: Radius.sheet,
    overflow: 'hidden',
  },
});
