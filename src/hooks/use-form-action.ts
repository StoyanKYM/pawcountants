import { useEffect, useRef, useState } from 'react';

import { showError } from '@/lib/errors';

/**
 * Runs saving, deleting or sharing once, then closes the form. After an error the form
 * stays open, so nothing the user typed is lost.
 */
export function useFormAction(onClose: () => void) {
  const [isBusy, setIsBusy] = useState(false);
  /** Changes at once, unlike state, so a very quick second tap does nothing. */
  const hasStarted = useRef(false);
  const isOpen = useRef(true);

  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);

  /** `action` can ask whether the form is still open, if the user may close it meanwhile. */
  async function run(action: (isOpen: () => boolean) => Promise<void>, errorMessage: string) {
    if (hasStarted.current) {
      return;
    }

    hasStarted.current = true;
    setIsBusy(true);
    try {
      await action(() => isOpen.current);
      // A form that is already closed must not close the next one.
      if (isOpen.current) {
        onClose();
      }
    } catch {
      hasStarted.current = false;
      setIsBusy(false);
      showError(errorMessage);
    }
  }

  return { isBusy, run };
}
