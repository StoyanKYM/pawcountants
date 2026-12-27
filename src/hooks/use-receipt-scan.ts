import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';

import {
  addExpense,
  getLastFromRegister,
  getReceiptExpense,
  type NewExpense,
} from '@/db/expenses';
import { strings } from '@/i18n';
import { formatDate } from '@/lib/dates';
import { DEFAULT_CURRENCY, formatAmount } from '@/lib/money';
import { parseReceipt, type Receipt } from '@/lib/receipt';

type Step =
  | { name: 'camera' }
  | { name: 'form'; receipt: Receipt; draft: Partial<NewExpense> }
  | { name: 'message'; heading: string; description: string };

const text = strings.scan;

/** The steps from a QR code to a saved expense. */
export function useReceiptScan() {
  const db = useSQLiteContext();
  const [step, setStep] = useState<Step>({ name: 'camera' });
  /** The camera sees a QR code that is not from a receipt. */
  const [isOtherCode, setIsOtherCode] = useState(false);
  /** Changes at once, unlike state. The camera reports the same code many times a second. */
  const isDone = useRef(false);
  /** Grows when a scan ends, so that an answer of the database that comes later is ignored. */
  const scan = useRef(0);

  const showMessage = (heading: string, description: string) =>
    setStep({ name: 'message', heading, description });

  const restart = useCallback(() => {
    scan.current++;
    isDone.current = false;
    setIsOtherCode(false);
    setStep({ name: 'camera' });
  }, []);

  /** What follows after a receipt: the form, or a message that the receipt is already added. */
  async function getNextStep(receipt: Receipt): Promise<Step> {
    const saved = await getReceiptExpense(db, receipt.code);
    if (saved) {
      const name = saved.description || saved.categoryName;
      const amount = formatAmount(saved.amount, saved.currency);
      return {
        name: 'message',
        heading: text.duplicate,
        description: text.duplicateDetails(name, amount, formatDate(saved.date)),
      };
    }

    const last = await getLastFromRegister(db, receipt.register);
    return {
      name: 'form',
      receipt,
      draft: {
        amount: receipt.total,
        currency: DEFAULT_CURRENCY,
        date: receipt.date,
        categoryId: last?.categoryId,
        description: last?.description,
      },
    };
  }

  /** Takes the text of a QR code. Only the first receipt counts, until `restart`. */
  async function read(code: string) {
    if (isDone.current) {
      return;
    }

    const receipt = parseReceipt(code);
    if (!receipt) {
      setIsOtherCode(true);
      return;
    }

    isDone.current = true;
    const current = scan.current;
    let next: Step;
    try {
      next = await getNextStep(receipt);
    } catch {
      next = { name: 'message', heading: text.failed, description: text.readFailed };
    }

    // By now the user can be on another tab, where a form must not open by itself.
    if (current === scan.current) {
      setStep(next);
    }
  }

  return {
    step,
    isOtherCode,
    read,
    /** Goes back to the camera, for the next receipt. */
    restart,
    save: async (expense: NewExpense, receipt: Receipt) => {
      await addExpense(db, expense, receipt.code);
      showMessage(
        text.added,
        text.addedDetails(formatAmount(expense.amount, expense.currency), formatDate(expense.date))
      );
    },
    /** Runs when the form closes, also after saving. Then the message is already there. */
    closeForm: () =>
      setStep((current) =>
        current.name === 'form'
          ? { name: 'message', heading: text.cancelled, description: text.cancelledDetails }
          : current
      ),
    cameraFailed: () => showMessage(text.failed, text.cameraFailed),
  };
}
