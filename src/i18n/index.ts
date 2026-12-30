import { bg } from './bg';
import { en } from './en';

/** All texts in all languages. Everything outside this folder reads `strings`. */
export const languages = { en, bg };
export type Language = keyof typeof languages;

/** Each language by its own name, so that everybody finds the way back to theirs. */
export const languageNames: Record<Language, string> = { en: 'English', bg: 'Български' };

export const isLanguage = (name: string | null): name is Language =>
  name !== null && Object.hasOwn(languages, name);

type Texts = Record<string, unknown>;

/** Copies the texts into `target`, and the sections one level deeper. */
function fill(target: Texts, source: Texts) {
  for (const [key, value] of Object.entries(source)) {
    target[key] =
      typeof value === 'object' && !Array.isArray(value)
        ? Object.assign((target[key] as Texts | undefined) ?? {}, value)
        : value;
  }
  return target;
}

/**
 * The texts in the chosen language. It is always the same object with the same sections, so a
 * file can keep one of them, like `const text = strings.scan`.
 */
export const strings = fill({}, en) as typeof en;

let current: Language = 'en';
export const getLanguage = () => current;

/**
 * Changes all texts. What is on the screen already does not notice, so the screens have to start
 * again after it (see useRestart).
 */
export function setLanguage(language: Language) {
  current = language;
  fill(strings, languages[language]);
}
