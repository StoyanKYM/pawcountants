import { useRef, useState } from 'react';
import { Alert } from 'react-native';

/**
 * Runs saving or deleting once, then closes the form. After an error the form
 * stays open, so nothing the user typed is lost.
 */
export function useFormAction(onClose: () => void) {
  const [isBusy, setIsBusy] = useState(false);
  /** Changes at once, unlike state, so a very quick second tap does nothing. */
  const hasStarted = useRef(false);

  async function run(action: () => Promise<void>, errorMessage: string) {
    if (hasStarted.current) {
      return;
    }

    hasStarted.current = true;
    setIsBusy(true);
    try {
      await action();
      onClose();
    } catch {
      hasStarted.current = false;
      setIsBusy(false);
      Alert.alert(errorMessage);
    }
  }

  return { isBusy, run };
}
