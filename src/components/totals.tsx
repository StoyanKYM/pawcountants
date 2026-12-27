import { StyleSheet, Text, View } from 'react-native';

import { Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';
import { DEFAULT_CURRENCY, formatAmount } from '@/lib/money';

type TotalsProps = {
  /** Undefined while loading. */
  spent?: number;
  saved?: number;
};

/** What was spent, in big letters, and what was saved. The two are never added together. */
export function Totals({ spent, saved = 0 }: TotalsProps) {
  const theme = useTheme();

  return (
    <View style={styles.totals}>
      <Text style={[Typography.label, { color: theme.text }]}>{strings.home.spent}</Text>
      <Text
        testID="spent"
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.1}
        style={[Typography.display, { color: theme.text }]}>
        {spent === undefined ? ' ' : formatAmount(spent, DEFAULT_CURRENCY)}
      </Text>
      {saved > 0 && (
        <Text testID="saved" style={[Typography.label, { color: theme.text }]}>
          {strings.home.saved(formatAmount(saved, DEFAULT_CURRENCY))}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  totals: {
    alignSelf: 'stretch',
  },
});
