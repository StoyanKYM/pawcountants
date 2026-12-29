import type { Expense } from '@/db/expenses';
import { getPaymentTotals } from '@/lib/payment';
import { getSpent } from '@/lib/split';
import { summarize } from '@/lib/summary';

/** Everything a report shows about the expenses of a month or a year. */
export function getReport(expenses: Expense[]) {
  /** What was spent in each month of the year, January first. Null means no expenses at all. */
  const months: (number | null)[] = Array(12).fill(null);
  /** The savings of the same months, January first. */
  const monthsSaved: number[] = Array(12).fill(0);
  let biggest: { expense: Expense; spent: number } | null = null;

  for (const expense of expenses) {
    const spent = getSpent(expense);
    const month = Number(expense.date.slice(5, 7)) - 1;
    months[month] = (months[month] ?? 0) + spent;
    monthsSaved[month] += expense.amount - spent;
    if (spent > (biggest?.spent ?? 0)) {
      biggest = { expense, spent };
    }
  }

  return {
    ...summarize(expenses),
    paymentTotals: getPaymentTotals(expenses),
    count: expenses.length,
    months,
    monthsSaved,
    /** The spent part of the biggest expense, without savings. */
    biggest,
  };
}

export type Report = ReturnType<typeof getReport>;
