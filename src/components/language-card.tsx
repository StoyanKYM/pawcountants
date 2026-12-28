import { Card } from '@/components/card';
import { LanguagePicker } from '@/components/language-picker';
import { strings } from '@/i18n';

/** The language in Settings. The pictures stay the same in every language. */
export function LanguageCard() {
  return (
    <Card title={strings.language.title} hint={strings.language.hint}>
      <LanguagePicker returnTo="/settings" />
    </Card>
  );
}
