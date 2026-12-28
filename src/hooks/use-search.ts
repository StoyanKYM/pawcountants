import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';

import { getAllExpenses } from '@/db/expenses';
import { useLoaded } from '@/hooks/use-loaded';
import { search, toIndex } from '@/lib/search';

/** Searches in the expenses of all years while the user types. */
export function useSearch() {
  const db = useSQLiteContext();
  const [query, setQuery] = useState('');
  const load = useCallback(async () => toIndex(await getAllExpenses(db)), [db]);
  const [index, reload] = useLoaded(load);
  const found = useMemo(() => (index ? search(index, query) : []), [index, query]);

  return {
    query,
    setQuery,
    /** Newest first. Nothing while there is no query. */
    found,
    /** The search has an answer, also when that answer is nothing. */
    isDone: index !== undefined && query.trim() !== '',
    /** Loads the expenses again, after a change. */
    reload,
  };
}
