import type { Category } from '@/db/categories';
import type { Expense } from '@/db/expenses';
import type { Recurring } from '@/db/recurring';
import { strings } from '@/i18n';
import { formatMonthName, formatPeriod, formatShortDate } from '@/lib/dates';
import { toAmountText } from '@/lib/money';
import { getReport } from '@/lib/report';
import { getShares } from '@/lib/split';

/** One line like "Barber - 55.00 (25 Dec)". */
export type DocumentLine = {
  label: string;
  value: string;
  note?: string;
  /** Stands out from the other lines. */
  isTotal?: boolean;
};

type DocumentSection = { title: string; lines: DocumentLine[] };

/** What a report says on paper. The PDF and the Word file are both made from this. */
export type ReportDocument = { title: string; subtitle: string; sections: DocumentSection[] };

/** What every kind of report file is made from. */
export type ReportContent = {
  /** "2026-12" for a month, "2026" for a year. */
  period: string;
  /** Newest first. */
  expenses: Expense[];
  /** In the order of the user. */
  categories: Category[];
  recurring: Recurring[];
};

const text = strings.document;
const toTotal = (label: string, amount: number): DocumentLine => ({
  label,
  value: toAmountText(amount),
  isTotal: true,
});

/** Without the year, because the title of the document has it. */
const formatDay = (date: string) => formatShortDate(date, date);

/**
 * The lines of one category, oldest first. Expenses with the same description share a line,
 * so that twelve rents take one line of a yearly report and not twelve.
 */
function getCategoryLines(expenses: Expense[], categoryId: number): DocumentLine[] {
  const lines = new Map<string, { label: string; amount: number; dates: Map<number, string> }>();

  for (const expense of [...expenses].reverse()) {
    for (const share of getShares(expense)) {
      if (share.categoryId !== categoryId) {
        continue;
      }
      const label = expense.description || text.noDescription;
      const line = lines.get(label.toLowerCase()) ?? { label, amount: 0, dates: new Map() };
      line.amount += share.amount;
      line.dates.set(expense.id, expense.date);
      lines.set(label.toLowerCase(), line);
    }
  }

  return [...lines.values()].map(({ label, amount, dates }) => {
    const [date] = dates.values();
    const note = dates.size === 1 ? formatDay(date) : text.times(dates.size);
    return { label, value: toAmountText(amount), note };
  });
}

/** The same order as in the user's own Word files: savings first, a summary at the end. */
export function getDocument({
  period,
  expenses,
  categories,
  recurring,
}: ReportContent): ReportDocument {
  const { spendingTotals, savingsTotals, paymentTotals, spent, saved, months } =
    getReport(expenses);
  const totals = new Map([...spendingTotals, ...savingsTotals].map(({ id, total }) => [id, total]));
  const used = categories.filter(({ id }) => totals.has(id));
  const spending = used.filter(({ isSaving }) => !isSaving);
  const savings = used.filter(({ isSaving }) => isSaving);
  const isYear = period.length === 4;

  const byCategory = [...savings, ...spending].map(({ id, name }) => ({
    title: name,
    lines: [...getCategoryLines(expenses, id), toTotal(text.total, totals.get(id)!)],
  }));

  const summary = {
    title: isYear ? text.yearSummary : text.monthSummary,
    lines: [
      ...spending.map(({ id, name }) => ({ label: name, value: toAmountText(totals.get(id)!) })),
      toTotal(text.totalSpent, spent),
      ...(saved > 0 ? [{ label: text.savings, value: toAmountText(saved) }] : []),
    ],
  };

  const byPayment = {
    title: strings.payment.title,
    lines: paymentTotals.map(({ payment, total }) => ({
      label: strings.payment[payment ?? 'unknown'],
      value: toAmountText(total),
    })),
  };

  const byMonth = {
    title: text.byMonth,
    lines: months.flatMap((amount, index) =>
      amount === null
        ? []
        : {
            label: formatMonthName(`${period}-${String(index + 1).padStart(2, '0')}`),
            value: toAmountText(amount),
          }
    ),
  };

  const yearly = {
    title: text.yearly,
    lines: recurring
      .filter(({ everyMonths }) => everyMonths === 12)
      .map(({ name, amount, nextDate }) => ({
        label: name,
        value: amount === null ? '?' : toAmountText(amount),
        note: formatShortDate(nextDate, ''), // Always with the year.
      })),
  };

  return {
    title: text.title(formatPeriod(period)),
    subtitle: text.subtitle,
    sections: [...byCategory, summary, byPayment, ...(isYear ? [byMonth] : []), yearly].filter(
      ({ lines }) => lines.length > 0
    ),
  };
}
