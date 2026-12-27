import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useToday } from '@/hooks/use-today';
import { strings } from '@/i18n';
import { formatMonthName, formatPeriod, formatShortDate } from '@/lib/dates';
import { DEFAULT_CURRENCY, formatAmount } from '@/lib/money';
import type { Report } from '@/lib/report';

type HighlightsProps = {
  /** "2026" for a year, "2026-12" for a month. */
  period: string;
  report: Report;
  previous: { period: string; spent: number };
  /** Whether more expenses can still come. */
  isOngoing: boolean;
};

const text = strings.reports;
const format = (amount: number) => formatAmount(amount, DEFAULT_CURRENCY);

/** The few most interesting things about a month or a year. */
export function Highlights({ period, report, previous, isOngoing }: HighlightsProps) {
  const theme = useTheme();
  const today = useToday();
  const { spent, spendingTotals, biggest, months, count } = report;
  const isYear = period.length === 4;
  const [top] = spendingTotals;

  function getDifference() {
    const difference = spent - previous.spent;
    if (difference === 0) {
      return text.same;
    }
    return difference > 0 ? text.more(format(difference)) : text.less(format(-difference));
  }

  function getMostExpensiveMonth() {
    const highest = Math.max(...months.map((month) => month ?? 0));
    const number = String(months.indexOf(highest) + 1).padStart(2, '0');
    return { value: formatMonthName(`${period}-${number}`), details: format(highest) };
  }

  const items = [
    // Without any spending before, there is nothing to compare with.
    previous.spent > 0 && {
      label: text.compared(formatPeriod(previous.period)),
      value: getDifference(),
      details: isOngoing ? text.soFar : undefined,
    },
    isYear && spent > 0 && { label: text.mostExpensiveMonth, ...getMostExpensiveMonth() },
    top && {
      label: text.top,
      value: top.name,
      details: text.share(Math.round((top.total / spent) * 100)),
    },
    biggest && {
      label: text.biggest,
      value: biggest.expense.description || biggest.expense.categoryName,
      details: `${format(biggest.spent)} · ${formatShortDate(biggest.expense.date, today)}`,
    },
    { label: text.count, value: String(count), details: undefined },
  ].filter((item) => item !== false && item !== null && item !== undefined);

  return (
    <Card title={text.highlights}>
      {items.map(({ label, value, details }) => (
        <View key={label} accessible style={styles.item}>
          <Text style={[Typography.small, { color: theme.textSecondary }]}>{label}</Text>
          <Text style={[Typography.heading, { color: theme.text }]}>{value}</Text>
          {details && <Text style={[Typography.small, { color: theme.text }]}>{details}</Text>}
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  item: {
    marginTop: Spacing.medium,
  },
});
