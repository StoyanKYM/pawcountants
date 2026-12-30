import { strings } from '@/i18n';

/**
 * Expense dates are plain text, "2026-12-26": a day on the calendar with no
 * time or time zone, so it stays the same day when the phone travels.
 */

export function toDateText(date: Date) {
  // Dates are compared as text. Without the zeros the year 150 would come after 2026.
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Noon on that day, so a clock change can never move it to another day. */
export function fromDateText(text: string) {
  const [year, month, day] = text.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

/** Whether the text is a real day. "2026-02-30" is not. */
export const isDateText = (text: string) => toDateText(fromDateText(text)) === text;

export function addDays(text: string, days: number) {
  const date = fromDateText(text);
  date.setDate(date.getDate() + days);
  return toDateText(date);
}

// The names of the months and days are our own. The phone would write "26.12" in Bulgarian.

/** "2026-12-26" gives "Sat, 26 Dec 2026". */
export function formatDate(text: string) {
  const date = fromDateText(text);
  return `${strings.dates.shortDays[date.getDay()]}, ${formatShortDate(text, '')}`;
}

/** "26 Dec", or "26 Dec 2025" when `today` is in another year. For lists with little room. */
export function formatShortDate(text: string, today: string) {
  const [year, month, day] = text.split('-');
  const short = `${Number(day)} ${strings.dates.shortMonths[Number(month) - 1]}`;
  return year === today.slice(0, 4) ? short : `${short} ${year}`;
}

/** A month is text too: "2026-12-26" gives "2026-12". */
export function toMonthText(date: string) {
  return date.slice(0, 7);
}

export function addMonths(month: string, months: number) {
  const date = fromDateText(`${month}-01`);
  date.setMonth(date.getMonth() + months);
  return toMonthText(toDateText(date));
}

/** That day of the month, or the last day when the month is too short. */
export function dateInMonth(month: string, day: number) {
  const [year, number] = month.split('-').map(Number);
  // Day 0 of the next month is the last day of this one.
  const lastDay = new Date(year, number, 0).getDate();
  return `${month}-${String(Math.min(day, lastDay)).padStart(2, '0')}`;
}

/** "2026-12" gives "December 2026". */
export const formatMonth = (month: string) => `${formatMonthName(month)} ${month.slice(0, 4)}`;

/** "2026-12" gives "December". */
export const formatMonthName = (month: string) =>
  strings.dates.months[Number(month.slice(5, 7)) - 1];

/** A period is a month like "2026-12" or a whole year like "2026". */
export function formatPeriod(period: string) {
  return period.length === 4 ? period : formatMonth(period);
}
