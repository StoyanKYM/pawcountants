import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { EmptyScreen } from '@/components/empty-screen';
import { ExpenseForm } from '@/components/expense-form';
import { Page } from '@/components/page';
import { ReceiptCamera } from '@/components/receipt-camera';
import { Sky } from '@/components/sky';
import { Spacing, Typography } from '@/constants/theme';
import { useCameraPermission } from '@/hooks/use-camera-permission';
import { useCategories } from '@/hooks/use-categories';
import { useReceiptScan } from '@/hooks/use-receipt-scan';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';

const text = strings.scan;

export default function ScanScreen() {
  const theme = useTheme();
  const isFocused = useIsFocused();
  const { isAllowed, canAsk, ask } = useCameraPermission();
  const { categories, add: addCategory } = useCategories();
  const {
    step,
    isOtherCode,
    read,
    readPicture,
    typeByHand,
    restart,
    save,
    closeForm,
    cameraFailed,
  } = useReceiptScan();
  const isReading = step.name === 'camera' && step.isReading;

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

  if (step.name === 'notFound') {
    return (
      <EmptyScreen
        mascot="kiwi"
        heading={text.notFound}
        description={text.notFoundDetails}
        action={{ label: text.pictureAgain, onPress: restart }}
        otherAction={{ label: text.byHand, onPress: typeByHand }}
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
    <>
      <Page
        mascot="kiwi"
        hero={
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
              {isReading ? text.holdStill : isOtherCode ? text.otherCode : text.hint}
            </Text>
          </View>
        }>
        <View style={styles.camera}>
          {/* The camera uses a lot of battery, so it runs only while the user needs it. */}
          {isFocused && step.name === 'camera' && (
            <ReceiptCamera
              onRead={read}
              onPicture={readPicture}
              isReading={isReading}
              onError={cameraFailed}
            />
          )}
        </View>
      </Page>

      {step.name === 'form' && (
        <ExpenseForm
          draft={step.draft}
          categories={categories}
          onSave={(expense) => save(expense, step.receipt)}
          onAddCategory={addCategory}
          onClose={closeForm}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  text: {
    gap: 4,
  },
  camera: {
    flex: 1,
    padding: Spacing.medium,
    paddingTop: Spacing.large,
  },
});
