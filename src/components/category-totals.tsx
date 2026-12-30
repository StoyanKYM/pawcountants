import { StyleSheet, Text, View } from 'react-native';

import { CategoryColors, Radius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';
import { DEFAULT_CURRENCY, formatAmount } from '@/lib/money';
import type { CategoryTotal } from '@/lib/summary';

/** Without a color of its own, the bar gets the color of the buttons. */
type Total = Omit<CategoryTotal, 'color'> & { color: number | null };

type CategoryTotalsProps = {
  title: string;
  totals: Total[];
  /** The amount of a full bar. Lists on the same screen share it, so their bars compare. */
  fullBar: number;
  /** Also shows how much that is for each of so many months. */
  averageOver?: number;
};

/** The biggest of all totals on a screen. */
export const getFullBar = (...lists: { total: number }[][]) =>
  Math.max(...lists.flat().map(({ total }) => total));

/** How much went to each category, with a bar for comparing them at a glance. */
export function CategoryTotals({ title, totals, fullBar, averageOver }: CategoryTotalsProps) {
  const theme = useTheme();

  return (
    <View>
      <Text accessibilityRole="header" style={[Typography.heading, { color: theme.text }]}>
        {title}
      </Text>
      {totals.map(({ id, name, color, total }) => {
        const amount = formatAmount(total, DEFAULT_CURRENCY);
        const average =
          averageOver &&
          strings.reports.average(formatAmount(Math.round(total / averageOver), DEFAULT_CURRENCY));

        return (
          <View
            key={id}
            accessible
            accessibilityLabel={[`${name}: ${amount}`, average].filter(Boolean).join(', ')}
            style={styles.row}>
            <View style={styles.text}>
              <Text style={[Typography.label, styles.name, { color: theme.text }]}>{name}</Text>
              <Text style={[Typography.label, styles.amount, { color: theme.text }]}>{amount}</Text>
            </View>
            <View style={[styles.track, { backgroundColor: theme.border }]}>
              <View
                style={[
                  styles.bar,
                  {
                    backgroundColor: color === null ? theme.primary : CategoryColors[color],
                    width: `${(total / fullBar) * 100}%`,
                  },
                ]}
              />
            </View>
            {average && (
              <Text style={[Typography.small, { color: theme.textSecondary }]}>{average}</Text>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    marginTop: Spacing.medium - 4,
    gap: 4,
  },
  text: {
    flexDirection: 'row',
    // The amount goes to a second line when the text of the phone is large.
    flexWrap: 'wrap',
    columnGap: Spacing.medium,
  },
  name: {
    flexShrink: 1,
  },
  amount: {
    marginLeft: 'auto',
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 8,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  bar: {
    height: 8,
    // Even a very small amount stays visible.
    minWidth: 4,
    borderRadius: Radius.pill,
  },
});
