import { createContext, Fragment, useContext, useState, type ReactNode } from 'react';

/** A tab, by the address of its file in src/app. */
export type Tab = '/' | '/settings';

const RestartContext = createContext<{ restart: (tab?: Tab) => void; firstTab: Tab }>({
  restart: () => {},
  firstTab: '/',
});

/**
 * Gives a function that starts all screens again, so that they load and draw everything from the
 * start. Then it opens Home, or the given tab.
 */
export const useRestart = () => useContext(RestartContext).restart;

/** The tab to open when the screens start. */
export const useFirstTab = () => useContext(RestartContext).firstTab;

/** What is inside starts again after a change that touches everything, like another language. */
export function RestartProvider({ children }: { children: ReactNode }) {
  const [{ count, firstTab }, setStart] = useState<{ count: number; firstTab: Tab }>({
    count: 0,
    firstTab: '/',
  });

  const restart = (tab: Tab = '/') =>
    setStart((before) => ({ count: before.count + 1, firstTab: tab }));

  return (
    <RestartContext.Provider value={{ restart, firstTab }}>
      {/* React throws away everything under an old key. */}
      <Fragment key={count}>{children}</Fragment>
    </RestartContext.Provider>
  );
}
