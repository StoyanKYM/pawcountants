import { createContext, Fragment, useContext, useState, type ReactNode } from 'react';

const RestartContext = createContext(() => {});

/** Gives a function that starts all screens again, so that they load everything from the start. */
export const useRestart = () => useContext(RestartContext);

/** What is inside starts again when all of its data was replaced. */
export function RestartProvider({ children }: { children: ReactNode }) {
  const [restarts, setRestarts] = useState(0);

  return (
    <RestartContext.Provider value={() => setRestarts((count) => count + 1)}>
      {/* React throws away everything under an old key. */}
      <Fragment key={restarts}>{children}</Fragment>
    </RestartContext.Provider>
  );
}
