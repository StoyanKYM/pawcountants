import Constants from 'expo-constants';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { LicensesScreen } from '@/components/licenses-screen';
import { CODE_URL, PRIVACY_URLS } from '@/constants/links';
import { Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getLanguage, strings } from '@/i18n';
import { openLink } from '@/lib/open-link';

const text = strings.about;

/** The version, the privacy policy, the code and the licenses. */
export function AboutCard() {
  const theme = useTheme();
  const [isReadingLicenses, setIsReadingLicenses] = useState(false);

  return (
    <Card title={text.title} hint={text.hint(Constants.expoConfig?.version ?? '')}>
      <View style={styles.buttons}>
        <Button
          label={text.privacy}
          variant="secondary"
          onPress={() => openLink(PRIVACY_URLS[getLanguage()])}
        />
        <Button label={text.code} variant="secondary" onPress={() => openLink(CODE_URL)} />
        <Button
          label={text.licenses}
          variant="secondary"
          onPress={() => setIsReadingLicenses(true)}
        />
      </View>
      <Text style={[Typography.small, styles.trademarks, { color: theme.textSecondary }]}>
        {text.trademarks}
      </Text>

      {isReadingLicenses && <LicensesScreen onClose={() => setIsReadingLicenses(false)} />}
    </Card>
  );
}

const styles = StyleSheet.create({
  buttons: {
    marginTop: Spacing.small,
    gap: Spacing.small,
  },
  trademarks: {
    marginTop: Spacing.medium,
  },
});
