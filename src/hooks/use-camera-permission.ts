import { useCameraPermissions } from 'expo-camera';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { strings } from '@/i18n';
import { showError } from '@/lib/errors';

/** Whether the app may use the camera, and how to ask for it. */
export function useCameraPermission() {
  const [permission, ask, check] = useCameraPermissions();

  // The user can change it in the settings of the phone and come back.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        check().catch(() => {}); // The last answer stays. The next return asks again.
      }
    });
    return () => subscription.remove();
  }, [check]);

  return {
    /** Null while the phone is still answering. */
    isAllowed: permission?.granted ?? null,
    /** False after the user refused for good. Only the settings of the phone can change that. */
    canAsk: permission?.canAskAgain ?? true,
    ask: () => ask().catch(() => showError(strings.scan.cameraFailed)),
  };
}
