import type { Expense } from '@/db/expenses';

export type CategoryTotal = {
  id: number;
  name: string;
  /** Index in CategoryColors. */
  color: number;
  /** Whole cents. */
  total: number;
};

const sum = (totals: CategoryTotal[]) => totals.reduce((all, { total }) => all + total, 0);

/**
 * Adds up expenses by category, the biggest first, with savings apart from spending.
 * All expenses must be in the same currency. For now the app only saves euro.
 */
export function summarize(expenses: Expense[]) {
  const spending = new Map<number, CategoryTotal>();
  const savings = new Map<number, CategoryTotal>();

  for (const expense of expenses) {
    const group = expense.isSaving ? savings : spending;
    const { categoryId: id, categoryName: name, categoryColor: color } = expense;
    const total = (group.get(id)?.total ?? 0) + expense.amount;
    group.set(id, { id, name, color, total });
  }

  const sorted = (group: Map<number, CategoryTotal>) =>
    [...group.values()].sort((a, b) => b.total - a.total);
  const spendingTotals = sorted(spending);
  const savingsTotals = sorted(savings);

  return {
    spendingTotals,
    savingsTotals,
    spent: sum(spendingTotals),
    saved: sum(savingsTotals),
  };
}
