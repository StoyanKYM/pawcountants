import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';
import { formatMonthName } from '@/lib/dates';
import { DEFAULT_CURRENCY, formatAmount } from '@/lib/money';
import type { Report } from '@/lib/report';

type MonthBarsProps = {
  /** For example "2026". */
  year: string;
  months: Report['months'];
  onOpen: (month: string) => void;
};

const HEIGHT = 140;

/** One bar for each month of a year. A tap opens the month. */
export function MonthBars({ year, months, onOpen }: MonthBarsProps) {
  const theme = useTheme();
  const highest = Math.max(...months.map((spent) => spent ?? 0));

  return (
    <View>
      <Text accessibilityRole="header" style={[Typography.heading, { color: theme.text }]}>
        {strings.reports.bars}
      </Text>
      <Text style={[Typography.small, { color: theme.textSecondary }]}>
        {strings.reports.barsHint}
      </Text>
      <View style={styles.bars}>
        {months.map((spent, index) => {
          const month = `${year}-${String(index + 1).padStart(2, '0')}`;
          const name = formatMonthName(month);

          return (
            <Pressable
              key={month}
              accessibilityRole="button"
              accessibilityLabel={`${name}: ${formatAmount(spent ?? 0, DEFAULT_CURRENCY)}`}
              accessibilityHint={strings.reports.barHint}
              disabled={spent === null}
              onPress={() => onOpen(month)}
              style={({ pressed }) => [styles.month, pressed && styles.pressed]}>
              <View style={[styles.space, { borderBottomColor: theme.fieldBorder }]}>
                {spent !== null && spent > 0 && (
                  <View
                    style={[
                      styles.bar,
                      { backgroundColor: theme.primary, height: (spent / highest) * HEIGHT },
                    ]}
                  />
                )}
              </View>
              <Text
                allowFontScaling={false}
                style={[
                  Typography.small,
                  styles.name,
                  { color: spent === null ? theme.textSecondary : theme.text },
                ]}>
                {name[0]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bars: {
    flexDirection: 'row',
    marginTop: 12,
  },
  month: {
    flex: 1,
  },
  space: {
    height: HEIGHT,
    justifyContent: 'flex-end',
    borderBottomWidth: 1,
  },
  bar: {
    // Even a very small amount stays visible.
    minHeight: 2,
    marginHorizontal: 3,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  name: {
    marginTop: 4,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
