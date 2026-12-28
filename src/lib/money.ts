import { strings } from '@/i18n';

/** Money is stored as whole cents, because fractions like 0.1 + 0.2 are not exact in JavaScript. */

export const DEFAULT_CURRENCY = 'EUR';

/** Reads what the user typed: "12,5" and "12.50" both give 1250. Anything unclear gives null. */
export function parseAmount(text: string): number | null {
  const match = /^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(text.trim());
  if (!match) {
    return null;
  }

  const [, whole, fraction = ''] = match;
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return cents > 0 ? cents : null;
}

/** 1250 gives "12.50", or "12,50" in Bulgarian: the way the user would type it. */
export function toAmountText(cents: number) {
  return (cents / 100).toFixed(2).replace('.', strings.decimal);
}

/** One for each language and currency. Making a new one for every row would be slow on a phone. */
const formatters = new Map<string, Intl.NumberFormat>();

/** 123450 and "EUR" give "€1,234.50", or "1234,50 €" in Bulgarian. */
export function formatAmount(cents: number, currency: string) {
  const key = `${strings.locale} ${currency}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(strings.locale, { style: 'currency', currency });
    formatters.set(key, formatter);
  }
  return formatter.format(cents / 100);
}
