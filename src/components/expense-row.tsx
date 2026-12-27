import { ListRow } from '@/components/list-row';
import type { Expense } from '@/db/expenses';
import { strings } from '@/i18n';
import { formatShortDate } from '@/lib/dates';
import { formatAmount } from '@/lib/money';

type ExpenseRowProps = {
  expense: Expense;
  onPress: () => void;
};

/** One expense in a list. Without a description, the category name takes its place. */
export function ExpenseRow({ expense, onPress }: ExpenseRowProps) {
  const date = formatShortDate(expense.date);

  return (
    <ListRow
      color={expense.categoryColor}
      title={expense.description || expense.categoryName}
      details={expense.description ? `${expense.categoryName} · ${date}` : date}
      value={formatAmount(expense.amount, expense.currency)}
      accessibilityHint={strings.expenses.editHint}
      onPress={onPress}
    />
  );
}
