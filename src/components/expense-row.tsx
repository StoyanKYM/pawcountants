import { ListRow } from '@/components/list-row';
import type { Expense } from '@/db/expenses';
import { useToday } from '@/hooks/use-today';
import { strings } from '@/i18n';
import { formatShortDate } from '@/lib/dates';
import { formatAmount } from '@/lib/money';
import { getShares } from '@/lib/split';

type ExpenseRowProps = {
  expense: Expense;
  onPress: () => void;
};

/**
 * One expense in a list, also when it is split. Without a description, the name of its category
 * takes its place.
 */
export function ExpenseRow({ expense, onPress }: ExpenseRowProps) {
  const today = useToday();
  const date = formatShortDate(expense.date, today);
  // Two parts can have the same category, for example after another category was deleted.
  const categories = [...new Set(getShares(expense).map(({ categoryName }) => categoryName))];
  const showCategories = expense.description !== '' || categories.length > 1;

  return (
    <ListRow
      color={expense.categoryColor}
      title={expense.description || expense.categoryName}
      details={showCategories ? `${categories.join(', ')} · ${date}` : date}
      value={formatAmount(expense.amount, expense.currency)}
      accessibilityHint={strings.expenses.editHint}
      onPress={onPress}
    />
  );
}
