import { StyleSheet, Text, View } from 'react-native';

import { IconButton } from '@/components/icon-button';
import { Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type PeriodSwitcherProps = {
  /** The month or the year on the screen. */
  label: string;
  /** Read aloud by screen readers, because the arrows show no text. */
  previousLabel: string;
  nextLabel: string;
  onMove: (step: -1 | 1) => void;
};

/** The name of a month or a year between two arrows. */
export function PeriodSwitcher({ label, previousLabel, nextLabel, onMove }: PeriodSwitcherProps) {
  const theme = useTheme();

  return (
    <View style={styles.row}>
      <IconButton
        icon={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }}
        label={previousLabel}
        onPress={() => onMove(-1)}
      />
      <Text
        accessibilityRole="header"
        accessibilityLiveRegion="polite"
        maxFontSizeMultiplier={1.3}
        style={[Typography.heading, { color: theme.text }]}>
        {label}
      </Text>
      <IconButton
        icon={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
        label={nextLabel}
        onPress={() => onMove(1)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // With the space inside the buttons, the arrows line up with the text of the page.
    marginHorizontal: -16,
  },
});
