import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';

import {
  countExpenses,
  createBackup,
  isTooNew,
  parseBackup,
  type Backup,
} from '@/db/backup';
import { confirmBackup, getBackupState, postponeBackup } from '@/db/backup-reminder';
import { useLoaded } from '@/hooks/use-loaded';
import { useToday } from '@/hooks/use-today';
import { strings } from '@/i18n';
import { makeFile, openShareMenu, pickTextFile } from '@/lib/share';

const text = strings.backup;

/**
 * Saves a backup, reminds of the next one, and finds the one to restore. The restoring itself
 * waits for a yes.
 */
export function useBackup() {
  const db = useSQLiteContext();
  const today = useToday();
  // Without an answer there is no reminder. That is not worth a message.
  const load = useCallback(() => getBackupState(db, today).catch(() => null), [db, today]);
  const [state, reload] = useLoaded(load);
  const [isBusy, setIsBusy] = useState(false);
  /** Changes at once, unlike state, so a very quick second tap does nothing. */
  const isRunning = useRef(false);
  /** The backup that the user picked, and how many expenses it would replace. */
  const [picked, setPicked] = useState<{ backup: Backup; replaced: number } | null>(null);

  async function run(action: () => Promise<void>, errorMessage: string) {
    if (isRunning.current) {
      return;
    }

    isRunning.current = true;
    setIsBusy(true);
    try {
      await action();
      await reload();
    } catch {
      Alert.alert(errorMessage);
    }
    isRunning.current = false;
    setIsBusy(false);
  }

  async function save() {
    const backup = await createBackup(db, today);
    const name = `Smart-Reports-Backup-${today}.json`;
    await openShareMenu(await makeFile(name, JSON.stringify(backup)), 'json');

    // The user can leave the share menu without choosing anything, and the app cannot tell.
    Alert.alert(text.isSaved, text.isSavedDetails, [
      { text: text.no },
      { text: text.yes, onPress: () => run(() => confirmBackup(db, today), strings.saveFailed) },
    ]);
  }

  async function pick() {
    const content = await pickTextFile();
    if (content === null) {
      return;
    }

    const backup = parseBackup(content);
    if (!backup || isTooNew(backup)) {
      Alert.alert(backup ? text.tooNew : text.notBackup);
      return;
    }
    setPicked({ backup, replaced: await countExpenses(db) });
  }

  return {
    isBusy,
    picked,
    /** The day of the last backup, null without one, or undefined while it is not known. */
    last: state?.last,
    isDue: state?.isDue ?? false,
    /** Hides the reminder for a week. */
    postpone: () => run(() => postponeBackup(db, today), strings.saveFailed),
    save: () => run(save, text.saveFailed),
    pick: () => run(pick, text.readFailed),
    /** Forgets the picked backup. */
    leave: () => setPicked(null),
  };
}
