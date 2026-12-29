import type { Expense } from '@/db/expenses';
import { getSpent } from '@/lib/split';

/** How an expense can be paid, in the order of the buttons. The database keeps these words. */
export const payments = ['cash', 'card', 'crypto'] as const;
export type Payment = (typeof payments)[number];

export const isPayment = (text: string | null): text is Payment =>
  payments.some((payment) => payment === text);

export type PaymentTotal = {
  /** Null stands for the expenses that do not say how they were paid. */
  payment: Payment | null;
  /** Whole cents. */
  total: number;
};

/**
 * What was spent with each kind of payment, without savings. Together it is all that was spent.
 * Empty when no expense says how it was paid, because then there is nothing to tell.
 */
export function getPaymentTotals(expenses: Expense[]): PaymentTotal[] {
  const totals = [...payments, null]
    .map((payment) => ({
      payment,
      total: expenses
        .filter(({ paidWith }) => paidWith === payment)
        .reduce((sum, expense) => sum + getSpent(expense), 0),
    }))
    .filter(({ total }) => total > 0);

  return totals.some(({ payment }) => payment !== null) ? totals : [];
}
