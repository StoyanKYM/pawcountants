import { useContext } from 'react';

import { TodayContext } from '@/components/today-provider';

/** Today as text, for example "2026-12-26". Changes when the app is opened on a new day. */
export function useToday() {
  return useContext(TodayContext);
}
