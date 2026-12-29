import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { list, texts } from '@/constants/licenses.json';
import { Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';

type License = (typeof list)[number];

type LicensesScreenProps = {
  onClose: () => void;
};

const text = strings.about;

/** Everything the app is built with. A tap on a name opens its license. */
export function LicensesScreen({ onClose }: LicensesScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  /** The license that is open, or null while the list is shown. */
  const [open, setOpen] = useState<License | null>(null);

  /** One step back: from a license to the list, and from the list to Settings. */
  const goBack = () => (open ? setOpen(null) : onClose());

  const title = (
    <View style={styles.title}>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={1.3}
        style={[Typography.display, { color: theme.accent }]}>
        {open ? open.name : text.licenses}
      </Text>
      <Text style={[Typography.small, { color: theme.textSecondary }]}>
        {open ? open.license : text.licensesHint}
      </Text>
    </View>
  );
  const contentStyle = [styles.content, { paddingBottom: insets.bottom + Spacing.large }];

  return (
    <Modal
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={goBack}>
      <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <Pressable accessibilityRole="button" onPress={goBack} style={styles.back}>
            <Text style={[Typography.label, { color: theme.textSecondary }]}>
              {open ? text.back : text.close}
            </Text>
          </Pressable>
        </View>

        {/* The key gives the license its own list, which starts at the top. */}
        {open ? (
          <FlatList
            key={open.name}
            data={texts[open.text].split('\n')}
            keyExtractor={(_, index) => String(index)}
            ListHeaderComponent={title}
            renderItem={({ item }) => (
              <Text selectable style={[Typography.small, styles.paragraph, { color: theme.text }]}>
                {item}
              </Text>
            )}
            contentContainerStyle={contentStyle}
          />
        ) : (
          <FlatList
            key="list"
            data={list}
            keyExtractor={({ name }) => name}
            ListHeaderComponent={title}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                onPress={() => setOpen(item)}
                style={({ pressed }) => [
                  styles.row,
                  { borderBottomColor: theme.border },
                  pressed && styles.pressed,
                ]}>
                <Text style={[Typography.label, { color: theme.text }]}>{item.name}</Text>
                <Text style={[Typography.small, { color: theme.textSecondary }]}>
                  {item.license}
                </Text>
              </Pressable>
            )}
            contentContainerStyle={contentStyle}
          />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    paddingVertical: Spacing.small,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  back: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: Spacing.medium,
  },
  content: {
    padding: Spacing.medium,
  },
  title: {
    gap: Spacing.small,
    marginBottom: Spacing.medium,
  },
  row: {
    minHeight: 64,
    justifyContent: 'center',
    paddingVertical: Spacing.small,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  paragraph: {
    marginBottom: Spacing.medium,
  },
  pressed: {
    opacity: 0.6,
  },
});
