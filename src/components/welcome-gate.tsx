import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState, type ReactNode } from 'react';

import { Welcome } from '@/components/welcome';
import { finishWelcome, needsWelcome } from '@/db/welcome';

/** Shows the welcome screens to a new user, and the app to everybody else. */
export function WelcomeGate({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  /** Undefined until the database answers. */
  const [isNew, setIsNew] = useState<boolean>();

  useEffect(() => {
    needsWelcome(db)
      .catch(() => false) // Not worth stopping the app.
      .then(setIsNew);
  }, [db]);

  function finish() {
    setIsNew(false);
    finishWelcome(db).catch(() => {}); // Then they come once more, on the next start.
  }

  if (isNew === undefined) {
    return null;
  }
  return isNew ? <Welcome onDone={finish} /> : children;
}
