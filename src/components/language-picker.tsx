import { useSQLiteContext } from 'expo-sqlite';

import { OptionGroup } from '@/components/option-group';
import { useRestart, type Tab } from '@/components/restart-provider';
import { changeLanguage } from '@/db/language';
import { getLanguage, languageNames, strings, type Language } from '@/i18n';
import { showError } from '@/lib/errors';

const languages = Object.entries(languageNames) as [Language, string][];

/** Chooses the language of all texts. Then the screens start again, on the tab `returnTo`. */
export function LanguagePicker({ returnTo }: { returnTo: Tab }) {
  const db = useSQLiteContext();
  const restart = useRestart();
  const current = getLanguage();

  async function choose(language: Language) {
    if (language === current) {
      return;
    }
    try {
      await changeLanguage(db, language);
      restart(returnTo);
    } catch {
      showError(strings.saveFailed);
    }
  }

  return (
    <OptionGroup
      options={languages.map(([value, label]) => ({ label, value }))}
      selected={current}
      onSelect={choose}
    />
  );
}
