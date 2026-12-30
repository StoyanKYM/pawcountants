import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { LanguagePicker } from '@/components/language-picker';
import { WelcomePage } from '@/components/welcome-page';
import { Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';
import { canCopyAutomatically } from '@/lib/automatic-copy';

const text = strings.welcome;

/**
 * Two screens for a new user: what the app promises, and where the expenses are.
 * Only promise what is true for the code. "We" do not collect anything, but the QR reader of
 * Google tells the phone's own Google services that it was used, and Android can keep a copy in
 * the user's Google account. So never write that nothing leaves the phone.
 */
export function Welcome({ onDone }: { onDone: () => void }) {
  const theme = useTheme();
  const [page, setPage] = useState<1 | 2>(1);

  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  // The back button of the phone goes to the first screen before it leaves the app.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setPage(1);
      return page === 2;
    });
    return () => subscription.remove();
  }, [page]);

  if (page === 2) {
    const automaticCopy = {
      icon: { android: 'cloud_done', web: 'cloud_done' },
      title: text.auto,
      details: text.autoDetails,
    } as const;
    return (
      <WelcomePage
        key="data"
        mascots={['hedgehog']}
        heading={text.onlyHere}
        description={text.onlyHereDetails}
        points={[
          {
            icon: { android: 'settings', web: 'settings' },
            title: text.where,
            details: text.whereDetails,
          },
          {
            icon: { android: 'calendar_month', web: 'calendar_month' },
            title: text.when,
            details: text.whenDetails,
          },
          ...(canCopyAutomatically() ? [automaticCopy] : []),
          {
            icon: { android: 'restore', web: 'restore' },
            title: text.newPhone,
            details: text.newPhoneDetails,
          },
        ]}
        actions={
          <>
            <Button label={text.start} onPress={onDone} />
            <Button label={text.back} variant="secondary" onPress={() => setPage(1)} />
          </>
        }
      />
    );
  }

  return (
    <WelcomePage
      key="promises"
      mascots={['fox', 'kiwi', 'hedgehog']}
      heading={text.hello}
      description={text.about}
      points={[
        {
          icon: { android: 'redeem', web: 'redeem' },
          title: text.free,
          details: text.freeDetails,
        },
        {
          icon: { android: 'block', web: 'block' },
          title: text.noAds,
          details: text.noAdsDetails,
        },
        {
          icon: { android: 'no_accounts', web: 'no_accounts' },
          title: text.noAccount,
          details: text.noAccountDetails,
        },
        {
          icon: { android: 'lock', web: 'lock' },
          title: text.private,
          details: text.privateDetails,
        },
      ]}
      actions={<Button label={text.next} onPress={() => setPage(2)} />}>
      <View style={styles.language}>
        <Text style={[Typography.smallLabel, { color: theme.text }]}>{text.language}</Text>
        <LanguagePicker returnTo="/" />
      </View>
    </WelcomePage>
  );
}

const styles = StyleSheet.create({
  language: {
    gap: Spacing.small,
  },
});
