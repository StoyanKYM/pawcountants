import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { addDueExpenses } from '@/db/recurring';
import { strings } from '@/i18n';
import { toDateText } from '@/lib/dates';
import { showError } from '@/lib/errors';

export const TodayContext = createContext('');

/**
 * Gives today's date to the whole app, and keeps it right when the app is opened again after
 * days in the background. A new day arrives only after its recurring expenses are added, so
 * every screen that loads for it finds them.
 */
export function TodayProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [today, setToday] = useState<string>();

  useEffect(() => {
    async function update() {
      const date = toDateText(new Date());
      try {
        await addDueExpenses(db, date);
      } catch {
        // The app still works without them. It tries again the next time it is opened.
        showError(strings.recurring.addDueFailed);
      }
      setToday(date);
    }

    update();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        update();
      }
    });
    return () => subscription.remove();
  }, [db]);

  return today && <TodayContext.Provider value={today}>{children}</TodayContext.Provider>;
}
