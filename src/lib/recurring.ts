import { addMonths, dateInMonth, toMonthText } from '@/lib/dates';

export type Schedule = {
  /** 1 is every month, 12 is every year. */
  everyMonths: number;
  /**
   * The day of the month, 1 to 31. It is kept apart from the date, so that a payment on the
   * 31st goes back to the 31st after a shorter month.
   */
  day: number;
  /** The first payment that is not among the expenses yet, for example "2026-12-26". */
  nextDate: string;
};

/** The payment after `nextDate`. */
export function getFollowingDate({ everyMonths, day, nextDate }: Schedule) {
  return dateInMonth(addMonths(toMonthText(nextDate), everyMonths), day);
}

/** The payments up to today, oldest first, and the first one after today. */
export function getDue(schedule: Schedule, today: string) {
  const due: string[] = [];
  let { nextDate } = schedule;

  while (nextDate <= today) {
    due.push(nextDate);
    nextDate = getFollowingDate({ ...schedule, nextDate });
  }

  return { due, nextDate };
}
