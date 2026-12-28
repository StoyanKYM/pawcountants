import type { KnownExpense } from '@/db/expenses';

/** More would push the rest of the form out of view, behind the keyboard. */
const MOST = 3;

/**
 * Finds what the user may be typing: descriptions with a word that starts with the text. The ones
 * that start with it themselves come first, and then the ones that are used most.
 */
export function suggest(known: KnownExpense[], text: string): KnownExpense[] {
  const start = text.trim().toLowerCase();
  if (start === '') {
    return [];
  }

  const found = new Map<string, KnownExpense>();
  for (const expense of known) {
    const name = expense.description.toLowerCase();
    if (name.startsWith(start) || name.includes(` ${start}`)) {
      // "Barber" and "barber" are the same. The one that was used last stays.
      const same = found.get(name);
      const count = expense.count + (same?.count ?? 0);
      found.set(name, { ...(same ?? expense), count });
    }
  }

  const isStart = ({ description }: KnownExpense) =>
    Number(description.toLowerCase().startsWith(start));
  return [...found.values()]
    .sort((a, b) => isStart(b) - isStart(a) || b.count - a.count)
    .slice(0, MOST);
}
