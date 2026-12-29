import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { getLastPayment } from '@/db/expenses';
import type { Payment } from '@/lib/payment';

/** How the last expense was paid, as a first choice for a new one. Null until it is known. */
export function useLastPayment() {
  const db = useSQLiteContext();
  const [payment, setPayment] = useState<Payment | null>(null);

  useEffect(() => {
    let isOpen = true;
    getLastPayment(db)
      .then((last) => isOpen && setPayment(last))
      // Only a convenience. Without it the user chooses, as in the first expense.
      .catch(() => {});
    return () => {
      isOpen = false;
    };
  }, [db]);

  return payment;
}
