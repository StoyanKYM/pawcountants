import type { Expense } from '@/db/expenses';
import {
  addDays,
  addMonths,
  dateInMonth,
  formatDate,
  formatMonth,
  formatShortDate,
  toDateText,
  toMonthText,
} from '@/lib/dates';
import { formatAmount, parseAmount, toAmountText } from '@/lib/money';
import { getDue } from '@/lib/recurring';
import { summarize } from '@/lib/summary';

test.each([
  ['12.50', 1250],
  ['12,5', 1250],
  [' 7 ', 700],
  ['0.05', 5],
  ['19.99', 1999],
  ['1234567.89', 123456789],
])('reads "%s" as %i cents', (text, cents) => {
  expect(parseAmount(text)).toBe(cents);
});

test.each(['', '0', '0.00', '-5', '1.234', '1,234.50', '12.', 'abc', '1e3'])(
  'refuses "%s"',
  (text) => {
    expect(parseAmount(text)).toBeNull();
  }
);

test.each([1, 5, 10, 1250, 1999, 100000, 123456789, 999999999])(
  '%i cents can be edited without changing',
  (cents) => {
    expect(parseAmount(toAmountText(cents))).toBe(cents);
  }
);

test('shows cents as money', () => {
  expect(formatAmount(123450, 'EUR')).toBe('€1,234.50');
});

test('moves between days, months, years and clock changes', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
  expect(addDays('2026-03-29', 1)).toBe('2026-03-30');
  expect(addDays('2026-10-25', -1)).toBe('2026-10-24');
});

test('uses the day on the phone, also around midnight', () => {
  expect(toDateText(new Date(2026, 11, 26, 0, 1))).toBe('2026-12-26');
  expect(toDateText(new Date(2026, 11, 26, 23, 59))).toBe('2026-12-26');
  expect(formatDate('2026-12-26')).toBe('Sat, 26 Dec 2026');
  expect(formatShortDate('2026-12-26', new Date(2026, 0, 1))).toBe('26 Dec');
  expect(formatShortDate('2026-12-26', new Date(2027, 0, 1))).toBe('26 Dec 2026');
});

test('moves between months, also over the new year', () => {
  expect(toMonthText('2026-12-26')).toBe('2026-12');
  expect(addMonths('2026-12', 1)).toBe('2027-01');
  expect(addMonths('2027-01', -1)).toBe('2026-12');
  expect(formatMonth('2027-01')).toBe('January 2027');
});

test('a day that a month does not have becomes its last day', () => {
  expect(dateInMonth('2027-01', 31)).toBe('2027-01-31');
  expect(dateInMonth('2027-02', 31)).toBe('2027-02-28');
  expect(dateInMonth('2028-02', 30)).toBe('2028-02-29');
  expect(dateInMonth('2027-04', 5)).toBe('2027-04-05');
});

describe('due payments', () => {
  const today = '2026-12-27';

  test('today counts, tomorrow does not', () => {
    const monthly = { everyMonths: 1, day: 27, nextDate: today };
    expect(getDue(monthly, today)).toEqual({ due: [today], nextDate: '2027-01-27' });
    expect(getDue({ ...monthly, day: 28, nextDate: '2026-12-28' }, today)).toEqual({
      due: [],
      nextDate: '2026-12-28',
    });
  });

  test('every year on 29 February uses the 28th until the next leap year', () => {
    const { due, nextDate } = getDue({ everyMonths: 12, day: 29, nextDate: '2024-02-29' }, today);
    expect(due).toEqual(['2024-02-29', '2025-02-28', '2026-02-28']);
    expect(nextDate).toBe('2027-02-28');
    expect(getDue({ everyMonths: 12, day: 29, nextDate }, '2027-03-01').nextDate).toBe('2028-02-29');
  });
});

describe('the summary of a month', () => {
  const expense = (categoryId: number, amount: number, isSaving = false): Expense => ({
    id: 0,
    amount,
    currency: 'EUR',
    date: '2026-12-26',
    description: '',
    categoryId,
    categoryName: `Category ${categoryId}`,
    categoryColor: categoryId,
    isSaving,
  });

  test('adds up each category, biggest first, with savings apart', () => {
    const summary = summarize([
      expense(1, 10),
      expense(2, 1999),
      expense(1, 20),
      expense(3, 15000, true),
      expense(2, 1),
    ]);

    expect(summary.spent).toBe(2030);
    expect(summary.saved).toBe(15000);
    expect(summary.spendingTotals).toEqual([
      { id: 2, name: 'Category 2', color: 2, total: 2000 },
      { id: 1, name: 'Category 1', color: 1, total: 30 },
    ]);
    expect(summary.savingsTotals.map(({ id }) => id)).toEqual([3]);
  });

  test('is zero for an empty month', () => {
    expect(summarize([])).toEqual({ spendingTotals: [], savingsTotals: [], spent: 0, saved: 0 });
  });
});
