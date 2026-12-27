import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { toDateText } from '@/lib/dates';

/** Today as text. Stays right when the app is opened again after days in the background. */
export function useToday() {
  const [today, setToday] = useState(() => toDateText(new Date()));

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setToday(toDateText(new Date()));
      }
    });
    return () => subscription.remove();
  }, []);

  return today;
}
