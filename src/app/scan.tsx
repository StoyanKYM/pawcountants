import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyScreen } from '@/components/empty-screen';
import { ExpenseForm } from '@/components/expense-form';
import { Mascot } from '@/components/mascot';
import { ReceiptCamera } from '@/components/receipt-camera';
import { Sky } from '@/components/sky';
import { Radius, Spacing, Typography } from '@/constants/theme';
import { useCameraPermission } from '@/hooks/use-camera-permission';
import { useCategories } from '@/hooks/use-categories';
import { useReceiptScan } from '@/hooks/use-receipt-scan';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';

const text = strings.scan;

export default function ScanScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const { isAllowed, canAsk, ask } = useCameraPermission();
  const { categories, add: addCategory } = useCategories();
  const { step, isOtherCode, read, restart, save, closeForm, cameraFailed } = useReceiptScan();

  // Leaving the screen ends the scan, so the next visit starts with the camera.
  useFocusEffect(useCallback(() => restart, [restart]));

  if (isAllowed === null) {
    return <Sky style={styles.screen}>{null}</Sky>;
  }

  if (!isAllowed) {
    return (
      <EmptyScreen
        mascot="kiwi"
        heading={text.heading}
        description={canAsk ? text.permission : text.blocked}
        action={
          canAsk
            ? { label: text.allow, onPress: ask }
            : { label: text.openSettings, onPress: () => Linking.openSettings() }
        }
      />
    );
  }

  if (step.name === 'message') {
    return (
      <EmptyScreen
        mascot="kiwi"
        heading={step.heading}
        description={step.description}
        action={{ label: text.again, onPress: restart }}
      />
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <Sky style={[styles.hero, { paddingTop: insets.top + Spacing.medium }]}>
        <View style={styles.text}>
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={1.3}
            style={[Typography.heading, { color: theme.text }]}>
            {text.heading}
          </Text>
          <Text
            accessibilityLiveRegion="polite"
            maxFontSizeMultiplier={1.3}
            style={[Typography.body, { color: theme.text }]}>
            {isOtherCode ? text.otherCode : text.hint}
          </Text>
        </View>
        <Mascot name="kiwi" height={130} />
      </Sky>

      <View style={[styles.sheet, { backgroundColor: theme.background }]}>
        {/* The camera uses a lot of battery, so it runs only while the user needs it. */}
        {isFocused && step.name === 'camera' && (
          <ReceiptCamera onRead={read} onError={cameraFailed} />
        )}
      </View>

      {step.name === 'form' && (
        <ExpenseForm
          draft={step.draft}
          categories={categories}
          onSave={(expense) => save(expense, step.receipt)}
          onAddCategory={addCategory}
          onClose={closeForm}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.large,
    // The sheet covers this much of the sky, so the kiwi stands on its edge.
    paddingBottom: Radius.sheet - 6,
    gap: Spacing.small,
  },
  text: {
    flex: 1,
    alignSelf: 'center',
    paddingBottom: Spacing.small,
    gap: 4,
  },
  sheet: {
    flex: 1,
    marginTop: -Radius.sheet,
    padding: Spacing.medium,
    paddingTop: Spacing.large,
    borderTopLeftRadius: Radius.sheet,
    borderTopRightRadius: Radius.sheet,
  },
});
