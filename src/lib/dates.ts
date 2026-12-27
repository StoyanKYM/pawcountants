/**
 * Expense dates are plain text, "2026-12-26": a day on the calendar with no
 * time or time zone, so it stays the same day when the phone travels.
 */

export function toDateText(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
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

/** "2026-12-26" gives "Sat, 26 Dec 2026". */
export function formatDate(text: string) {
  return fromDateText(text).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** "26 Dec", or "26 Dec 2025" when `today` is in another year. For lists with little room. */
export function formatShortDate(text: string, today: string) {
  const isThisYear = text.slice(0, 4) === today.slice(0, 4);

  return fromDateText(text).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: isThisYear ? undefined : 'numeric',
  });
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
export function formatMonth(month: string) {
  return fromDateText(`${month}-01`).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
  });
}

/** "2026-12" gives "December". */
export function formatMonthName(month: string) {
  return fromDateText(`${month}-01`).toLocaleDateString('en-GB', { month: 'long' });
}

/** A period is a month like "2026-12" or a whole year like "2026". */
export function formatPeriod(period: string) {
  return period.length === 4 ? period : formatMonth(period);
}
