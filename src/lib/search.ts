import type { Expense } from '@/db/expenses';
import { getShares } from '@/lib/split';

type Entry = {
  expense: Expense;
  /** Its description and categories in small letters. */
  names: string;
  /** For example "55.00". */
  amount: string;
};

/**
 * Prepares the expenses, so that every letter the user types searches quickly. SQLite cannot do
 * the search itself, because it does not know that "Н" and "н" are the same letter.
 */
export const toIndex = (expenses: Expense[]): Entry[] =>
  expenses.map((expense) => ({
    expense,
    names: [expense.description, ...getShares(expense).map(({ categoryName }) => categoryName)]
      .join(' ')
      .toLowerCase(),
    amount: (expense.amount / 100).toFixed(2),
  }));

/**
 * Finds the expenses that have every word of the query, in any order. A word is a part of the
 * description or of a category, or the start of the amount: "55" finds 55.00 and 55.40.
 */
export function search(index: Entry[], query: string): Expense[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return [];
  }

  return index
    .filter(({ names, amount }) =>
      words.every((word) => names.includes(word) || amount.startsWith(word.replace(',', '.')))
    )
    .map(({ expense }) => expense);
}
