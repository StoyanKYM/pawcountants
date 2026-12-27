import { StyleSheet, Text, View } from 'react-native';

import { CategoryColors, Spacing, Typography } from '@/constants/theme';
import type { Expense } from '@/db/expenses';
import { useTheme } from '@/hooks/use-theme';
import { formatShortDate } from '@/lib/dates';
import { formatAmount } from '@/lib/money';

/** One expense in a list. Without a description, the category name takes its place. */
export function ExpenseRow({ expense }: { expense: Expense }) {
  const theme = useTheme();
  const date = formatShortDate(expense.date);

  return (
    <View accessible style={[styles.row, { borderBottomColor: theme.border }]}>
      <View style={[styles.dot, { backgroundColor: CategoryColors[expense.categoryColor] }]} />
      <View style={styles.text}>
        <Text style={[Typography.label, { color: theme.text }]}>
          {expense.description || expense.categoryName}
        </Text>
        <Text style={[Typography.small, { color: theme.textSecondary }]}>
          {expense.description ? `${expense.categoryName} · ${date}` : date}
        </Text>
      </View>
      <Text style={[Typography.label, styles.amount, { color: theme.text }]}>
        {formatAmount(expense.amount, expense.currency)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    paddingVertical: Spacing.small,
    gap: Spacing.medium,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  text: {
    flex: 1,
  },
  amount: {
    fontVariant: ['tabular-nums'],
  },
});
