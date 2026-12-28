import type { SQLiteDatabase } from 'expo-sqlite';

import { getSetting, insertSetting } from '@/db/settings';
import { inTransaction } from '@/db/transaction';
import { isLanguage, languages, setLanguage, strings, type Language } from '@/i18n';

/** Uses the saved language for all texts. English until the user chooses. */
export async function loadLanguage(db: SQLiteDatabase) {
  const saved = await getSetting(db, 'language').catch(() => null); // Not worth stopping the app.
  setLanguage(isLanguage(saved) ? saved : 'en');
}

/**
 * Saves the language and uses it from now on. The categories that every phone starts with get
 * their name in the new language, but never one that the user has renamed.
 */
export async function changeLanguage(db: SQLiteDatabase, language: Language) {
  const before = strings.categories.defaults;
  const after = languages[language].categories.defaults;

  await inTransaction(db, async () => {
    await insertSetting(db, 'language', language);
    for (const [index, name] of after.entries()) {
      await db.runAsync(
        `UPDATE categories SET name = ?
         WHERE name = ? AND NOT EXISTS (SELECT 1 FROM categories WHERE name = ?)`,
        name,
        before[index],
        name
      );
    }
  });
  setLanguage(language);
}
