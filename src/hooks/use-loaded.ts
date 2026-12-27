import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';

import { strings } from '@/i18n';

/**
 * Runs `load` on every visit to the screen, because other screens can change the data, and
 * every time `load` itself changes. Gives its last result, and a function that runs it again.
 */
export function useLoaded<Result>(load: () => Promise<Result>) {
  const [result, setResult] = useState<Result>();
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const id = ++latest.current;
    try {
      const loaded = await load();
      // After quick taps on the arrows, an older answer can come last. Ignore it.
      if (id === latest.current) {
        setResult(() => loaded);
      }
    } catch {
      if (id === latest.current) {
        Alert.alert(strings.loadFailed);
      }
    }
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  return [result, reload] as const;
}
