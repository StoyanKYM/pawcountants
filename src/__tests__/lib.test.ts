import { addDays, formatDate, formatShortDate, toDateText } from '@/lib/dates';
import { formatAmount, parseAmount, toAmountText } from '@/lib/money';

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
