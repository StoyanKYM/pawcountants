import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';

import { getSetting, saveSetting } from '@/db/settings';
import { strings } from '@/i18n';
import { showError } from '@/lib/errors';

/** What the user can choose. "system" follows the phone. */
export const appearances = ['system', 'light', 'dark'] as const;
export type AppearanceChoice = (typeof appearances)[number];

type AppearanceContextValue = {
  choice: AppearanceChoice;
  setChoice: (choice: AppearanceChoice) => void;
  /** The look that is on the screen right now. */
  scheme: 'light' | 'dark';
};

const AppearanceContext = createContext<AppearanceContextValue>({
  choice: 'system',
  setChoice: () => {},
  scheme: 'light',
});

export const useAppearance = () => useContext(AppearanceContext);

/** Remembers the chosen look and gives it to the whole app. */
export function AppearanceProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const phoneScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [choice, setChoice] = useState<AppearanceChoice>();

  useEffect(() => {
    getSetting(db, 'appearance')
      .catch(() => null) // The look is not worth stopping the app for.
      .then((saved) => setChoice(appearances.find((name) => name === saved) ?? 'system'));
  }, [db]);

  // Parts drawn by Android itself, like the calendar and the keyboard, follow this.
  useEffect(() => {
    if (choice && Platform.OS !== 'web') {
      Appearance.setColorScheme(choice === 'system' ? 'auto' : choice);
    }
  }, [choice]);

  // Wait for the saved choice, so that the app never starts in the wrong colors.
  if (!choice) {
    return null;
  }

  return (
    <AppearanceContext.Provider
      value={{
        choice,
        setChoice: (next) => {
          setChoice(next);
          saveSetting(db, 'appearance', next).catch(() => showError(strings.saveFailed));
        },
        scheme: choice === 'system' ? phoneScheme : choice,
      }}>
      {children}
    </AppearanceContext.Provider>
  );
}
