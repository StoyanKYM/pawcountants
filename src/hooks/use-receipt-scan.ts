import type { CameraView } from 'expo-camera';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';

import { addExpense, getLastFromRegister, getReceiptExpense, type NewExpense } from '@/db/expenses';
import { strings } from '@/i18n';
import { formatDate } from '@/lib/dates';
import { DEFAULT_CURRENCY, formatAmount } from '@/lib/money';
import { parseReceipt, type Receipt } from '@/lib/receipt';
import { takeReceiptCode } from '@/lib/receipt-photo';

type Step =
  /** `isReading` while the app takes a picture and reads it. The live camera still works then. */
  | { name: 'camera'; isReading: boolean }
  /** Without a receipt the user types everything. */
  | { name: 'form'; receipt?: Receipt; draft?: Partial<NewExpense> }
  /** There is no receipt code in the picture. */
  | { name: 'notFound' }
  | { name: 'message'; heading: string; description: string };

const text = strings.scan;

const start: Step = { name: 'camera', isReading: false };

/** The steps from a QR code to a saved expense. */
export function useReceiptScan() {
  const db = useSQLiteContext();
  const [step, setStep] = useState<Step>(start);
  /** The camera sees a QR code that is not from a receipt. */
  const [isOtherCode, setIsOtherCode] = useState(false);
  /** Changes at once, unlike state. The camera reports the same code many times a second. */
  const isDone = useRef(false);
  /** One picture for one scan, also after two very quick taps. */
  const hasPicture = useRef(false);
  /** Grows when a scan ends, so that an answer of the database that comes later is ignored. */
  const scan = useRef(0);

  const showMessage = (heading: string, description: string) =>
    setStep({ name: 'message', heading, description });

  const restart = useCallback(() => {
    scan.current++;
    isDone.current = false;
    hasPicture.current = false;
    setIsOtherCode(false);
    setStep(start);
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

  /** Looks for the receipt in a picture, when the live camera does not find the code. */
  async function readPicture(camera: CameraView) {
    if (isDone.current || hasPicture.current) {
      return;
    }

    hasPicture.current = true;
    const current = scan.current;
    setStep({ name: 'camera', isReading: true });
    // By the end the user can be on another tab, or the live camera has found the code.
    const isWanted = () => current === scan.current && !isDone.current;
    const code = await takeReceiptCode(camera, isWanted).catch(() => null);
    if (!isWanted()) {
      return;
    }

    if (code) {
      await read(code);
    } else {
      isDone.current = true;
      setStep({ name: 'notFound' });
    }
  }

  return {
    step,
    isOtherCode,
    read,
    readPicture,
    /** Opens an empty form. */
    typeByHand: () => setStep({ name: 'form' }),
    /** Goes back to the camera, for the next receipt. */
    restart,
    save: async (expense: NewExpense, receipt?: Receipt) => {
      await addExpense(db, expense, receipt?.code);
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
