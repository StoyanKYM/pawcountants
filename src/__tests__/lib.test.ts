import type { Expense } from '@/db/expenses';
import {
  addDays,
  addMonths,
  dateInMonth,
  formatDate,
  formatMonth,
  formatMonthName,
  formatPeriod,
  formatShortDate,
  isDateText,
  toDateText,
  toMonthText,
} from '@/lib/dates';
import { formatAmount, parseAmount, toAmountText } from '@/lib/money';
import { parseReceipt } from '@/lib/receipt';
import { getDue } from '@/lib/recurring';
import { getReport } from '@/lib/report';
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

test('a year always has four digits, so that dates can be compared as text', () => {
  expect(addDays('1000-01-01', -1)).toBe('0999-12-31');
  expect(addMonths('0999-12', 1)).toBe('1000-01');
  expect(isDateText('0150-01-01')).toBe(true);
});

test('uses the day on the phone, also around midnight', () => {
  expect(toDateText(new Date(2026, 11, 26, 0, 1))).toBe('2026-12-26');
  expect(toDateText(new Date(2026, 11, 26, 23, 59))).toBe('2026-12-26');
  expect(formatDate('2026-12-26')).toBe('Sat, 26 Dec 2026');
  expect(formatShortDate('2026-12-26', '2026-01-01')).toBe('26 Dec');
  expect(formatShortDate('2026-12-26', '2027-01-01')).toBe('26 Dec 2026');
});

test('moves between months, also over the new year', () => {
  expect(toMonthText('2026-12-26')).toBe('2026-12');
  expect(addMonths('2026-12', 1)).toBe('2027-01');
  expect(addMonths('2027-01', -1)).toBe('2026-12');
  expect(formatMonth('2027-01')).toBe('January 2027');
  expect(formatMonthName('2027-01')).toBe('January');
  expect(formatPeriod('2027-01')).toBe('January 2027');
  expect(formatPeriod('2027')).toBe('2027');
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
    expect(getDue({ everyMonths: 12, day: 29, nextDate }, '2027-03-01').nextDate).toBe(
      '2028-02-29'
    );
  });
});

describe('the QR code of a receipt', () => {
  const code = '50123456*0012345*2026-12-26*18:42:10*23.40';

  test('gives the cash register, the date and the total', () => {
    const receipt = { code, register: '50123456', date: '2026-12-26', total: 2340 };
    expect(parseReceipt(code)).toEqual(receipt);
    expect(parseReceipt(` ${code}\n`)).toEqual(receipt);
  });

  test('can have letters, a long number and a short total', () => {
    expect(parseReceipt('ABCD001234*0000000000123456*2026-12-24*09:05:00*9.5')).toMatchObject({
      register: 'ABCD001234',
      total: 950,
    });
  });

  test('is in leva before 2026, and becomes euro', () => {
    expect(parseReceipt('50123456*1*2025-12-31*23:59:59*19.56')?.total).toBe(1000);
    expect(parseReceipt('50123456*2*2026-01-01*00:00:01*19.56')?.total).toBe(1956);
  });

  test.each([
    '',
    'https://example.com/?a=1*2*3*4*5',
    '50123456*0012345*2026-12-26*18:42:10',
    '50123456*0012345*2026-12-26*18:42:10*0.00',
    '50123456*0012345*2026-12-26*18:42:10*-5.00',
    '50123456*0012345*2026-02-30*18:42:10*5.00',
    '50123456*0012345*26.12.2026*18:42:10*5.00',
    '50123456*0012345*2026-12-26*18:42:10*5.00*extra',
    '%*0012345*2026-12-26*18:42:10*5.00',
  ])('refuses "%s"', (text) => {
    expect(parseReceipt(text)).toBeNull();
  });
});

const expense = (categoryId: number, amount: number, isSaving = false): Expense => ({
  id: 0,
  amount,
  currency: 'EUR',
  date: '2026-12-26',
  description: '',
  paidWith: null,
  categoryId,
  categoryName: `Category ${categoryId}`,
  categoryColor: categoryId,
  isSaving,
  parts: [],
});

describe('the summary of a month', () => {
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

  test('gives every part of a split expense to its own category', () => {
    const part = (categoryId: number, amount: number, isSaving = false) => {
      const { categoryName, categoryColor } = expense(categoryId, amount);
      return { categoryId, categoryName, categoryColor, isSaving, amount };
    };
    const receipt = {
      ...expense(1, 2340),
      parts: [part(2, 1000), part(3, 500, true), part(1, 40)],
    };
    const summary = summarize([receipt, expense(2, 5)]);

    expect(summary.spendingTotals).toMatchObject([
      { id: 2, total: 1005 },
      { id: 1, total: 840 },
    ]);
    expect(summary.savingsTotals).toMatchObject([{ id: 3, total: 500 }]);
    expect(summary.spent + summary.saved).toBe(2345);
  });

  test('is zero for an empty month', () => {
    expect(summarize([])).toEqual({ spendingTotals: [], savingsTotals: [], spent: 0, saved: 0 });
  });
});

describe('a report', () => {
  const on = (date: string, amount: number, isSaving = false) => ({
    ...expense(isSaving ? 9 : 1, amount, isSaving),
    date,
  });

  test('adds up every month, and knows a month without expenses from one without spending', () => {
    const report = getReport([
      on('2026-12-31', 5),
      on('2026-12-01', 10),
      on('2026-03-15', 700),
      on('2026-01-02', 300, true),
    ]);

    expect(report.months).toEqual([0, null, 700, ...Array(8).fill(null), 15]);
    expect(report.monthsSaved).toEqual([300, ...Array(11).fill(0)]);
    expect(report).toMatchObject({ spent: 715, saved: 300, count: 4 });
  });

  test('finds the biggest expense without counting savings', () => {
    const split = {
      ...on('2026-12-05', 1000),
      parts: [{ ...expense(9, 0, true), amount: 900 }],
    };
    const { biggest } = getReport([split, on('2026-12-04', 5000, true), on('2026-12-03', 150)]);

    expect(biggest).toMatchObject({ spent: 150, expense: { date: '2026-12-03' } });
    expect(getReport([on('2026-12-04', 5000, true)]).biggest).toBeNull();
    expect(getReport([])).toMatchObject({ biggest: null, count: 0, spent: 0 });
  });
});
