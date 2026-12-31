import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import { canComment, REVIEW_URL } from '@/constants/links';
import { finishReview, isReviewDue, postponeReview } from '@/db/review';
import { useLoaded } from '@/hooks/use-loaded';
import { useToday } from '@/hooks/use-today';
import { strings } from '@/i18n';
import { hadErrorOn, showError } from '@/lib/errors';
import { openLink } from '@/lib/open-link';

/** Gives what opens the app in Google Play. After that the card on Home never comes back. */
export function useReviewLink() {
  const db = useSQLiteContext();

  return async () => {
    openLink(REVIEW_URL);
    // If this is not saved, the card asks once more. That is not worth a message.
    await finishReview(db).catch(() => {});
  };
}

/** Whether to ask for a comment in Google Play, and the two answers. */
export function useReview() {
  const db = useSQLiteContext();
  const today = useToday();
  const openReview = useReviewLink();
  const load = useCallback(
    async () => canComment() && !hadErrorOn(today) && isReviewDue(db, today).catch(() => false),
    [db, today]
  );
  const [isDue, reload] = useLoaded(load);

  return {
    isDue: isDue ?? false,
    open: async () => {
      await openReview();
      await reload();
    },
    /** Hides the card for three months. */
    postpone: async () => {
      try {
        await postponeReview(db, today);
        await reload();
      } catch {
        showError(strings.saveFailed);
      }
    },
  };
}
