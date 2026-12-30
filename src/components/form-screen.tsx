import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { FieldsWithError } from '@/components/field';
import { Radius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';

type FormScreenProps = {
  title: string;
  /** True while saving or deleting. */
  isBusy?: boolean;
  /** "Save", if left out. */
  saveLabel?: string;
  onSave: () => void;
  onClose: () => void;
  children: ReactNode;
};

/** A form that covers the whole screen, with Cancel and Save at the top. */
export function FormScreen({
  title,
  isBusy = false,
  saveLabel = strings.save,
  onSave,
  onClose,
  children,
}: FormScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const content = useRef<ComponentRef<typeof View>>(null);
  const [fieldsWithError] = useState(() => new Set<ComponentRef<typeof View>>());
  /** How many times the user tapped Save. */
  const [tries, setTries] = useState(0);

  // Save is always in sight, but what is missing can be above or below. This brings it in sight.
  useEffect(() => {
    if (tries === 0 || !content.current) {
      return;
    }
    let first = Infinity;
    for (const field of fieldsWithError) {
      field.measureLayout(content.current, (_x, y) => {
        if (y < first) {
          first = y;
          scroll.current?.scrollTo({ y: Math.max(0, y - Spacing.medium) });
        }
      });
    }
  }, [tries, fieldsWithError]);

  function save() {
    onSave();
    setTries((count) => count + 1);
  }

  /** Not while saving, because then nobody would see whether it worked. */
  function close() {
    if (!isBusy) {
      onClose();
    }
  }

  return (
    <Modal
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={close}>
      <KeyboardAvoidingView
        behavior="padding"
        style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
        {/* Save is at the top, where the keyboard cannot cover it. */}
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <Pressable accessibilityRole="button" onPress={close} style={styles.cancel}>
            <Text style={[Typography.label, { color: theme.textSecondary }]}>{strings.cancel}</Text>
          </Pressable>
          {/* The frame sets it apart from the selected options, which are green as well. */}
          <View style={[styles.save, { borderColor: theme.accent }]}>
            <Button label={saveLabel} disabled={isBusy} onPress={save} />
          </View>
        </View>

        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled">
          <View
            ref={content}
            style={[styles.content, { paddingBottom: insets.bottom + Spacing.large }]}>
            <Text
              accessibilityRole="header"
              maxFontSizeMultiplier={1.3}
              style={[Typography.display, { color: theme.accent }]}>
              {title}
            </Text>
            <FieldsWithError value={fieldsWithError}>{children}</FieldsWithError>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: Spacing.medium,
    paddingVertical: Spacing.small,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cancel: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: Spacing.medium,
  },
  save: {
    padding: 3,
    borderWidth: 2,
    borderRadius: Radius.pill,
  },
  content: {
    padding: Spacing.medium,
    gap: Spacing.large,
  },
});
