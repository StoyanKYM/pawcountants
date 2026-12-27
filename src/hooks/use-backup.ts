import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState } from 'react';
import { Alert } from 'react-native';

import {
  countExpenses,
  createBackup,
  isTooNew,
  parseBackup,
  type Backup,
} from '@/db/backup';
import { useToday } from '@/hooks/use-today';
import { strings } from '@/i18n';
import { makeFile, openShareMenu, pickTextFile } from '@/lib/share';

const text = strings.backup;

/** Saves a backup, and finds the one to restore. The restoring itself waits for a yes. */
export function useBackup() {
  const db = useSQLiteContext();
  const today = useToday();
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
    save: () => run(save, text.saveFailed),
    pick: () => run(pick, text.readFailed),
    /** Forgets the picked backup. */
    leave: () => setPicked(null),
  };
}
