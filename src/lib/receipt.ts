import { fromDateText, toDateText } from '@/lib/dates';
import { parseAmount } from '@/lib/money';

export type Receipt = {
  /** The whole text of the QR code. No two receipts have the same one. */
  code: string;
  /** The number of the cash register. A shop can have several. */
  register: string;
  /** For example "2026-12-26". */
  date: string;
  /** Whole euro cents. */
  total: number;
};

/** Since this day the receipts are in euro. The older ones are in leva. */
const EURO_START = '2026-01-01';
const LEVA_IN_ONE_EURO = 1.95583;

/**
 * Reads the QR code that Ordinance N-18 requires on every Bulgarian receipt, for example
 * "50123456*0012345*2026-12-26*18:42:10*23.40": the cash register, the number of the receipt,
 * the date, the time and the total. Any other text gives null.
 */
export function parseReceipt(text: string): Receipt | null {
  const code = text.trim();
  const match = /^([A-Za-z\d]+)\*\d+\*(\d{4}-\d\d-\d\d)\*\d\d:\d\d:\d\d\*(\d+(?:\.\d+)?)$/.exec(code);
  if (!match) {
    return null;
  }

  const [, register, date, totalText] = match;
  const total = parseAmount(totalText);
  const isRealDate = toDateText(fromDateText(date)) === date;
  if (total === null || !isRealDate) {
    return null;
  }

  return {
    code,
    register,
    date,
    total: date < EURO_START ? Math.round(total / LEVA_IN_ONE_EURO) : total,
  };
}
