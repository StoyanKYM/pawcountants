import type { Expense, NewPart, Part } from '@/db/expenses';

/** What is left of the amount after the parts for other categories. */
export function getRest(amount: number, parts: NewPart[]) {
  return parts.reduce((rest, part) => rest - part.amount, amount);
}

/** The part of an expense that is not put aside as savings. */
export function getSpent(expense: Expense) {
  return getShares(expense)
    .filter(({ isSaving }) => !isSaving)
    .reduce((spent, { amount }) => spent + amount, 0);
}

/** How much of an expense goes to each category. The first share is the rest in its own category. */
export function getShares(expense: Expense): Part[] {
  const { categoryId, categoryName, categoryColor, isSaving, amount, parts } = expense;
  return [
    { categoryId, categoryName, categoryColor, isSaving, amount: getRest(amount, parts) },
    ...parts,
  ];
}
