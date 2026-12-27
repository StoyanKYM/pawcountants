import { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { appearances, useAppearance } from '@/components/appearance-provider';
import { Button } from '@/components/button';
import { CategoryDialog } from '@/components/category-dialog';
import { CategoryRow } from '@/components/category-row';
import { Option } from '@/components/option';
import { Radius, Spacing, Typography } from '@/constants/theme';
import type { Category } from '@/db/categories';
import { useCategories } from '@/hooks/use-categories';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';

export default function SettingsScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const appearance = useAppearance();
  const { categories, add, rename, remove, move } = useCategories();
  /** The category being renamed, 'new' while adding one, or null when the dialog is closed. */
  const [editing, setEditing] = useState<Category | 'new' | null>(null);

  const renaming = editing === 'new' ? null : editing;

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={1.3}
          style={[Typography.display, { color: theme.text }]}>
          {strings.settings.title}
        </Text>

        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text accessibilityRole="header" style={[Typography.heading, { color: theme.text }]}>
            {strings.appearance.title}
          </Text>
          <Text style={[Typography.small, styles.hint, { color: theme.textSecondary }]}>
            {strings.appearance.hint}
          </Text>
          <View accessibilityRole="radiogroup" style={styles.options}>
            {appearances.map((name) => (
              <Option
                key={name}
                label={strings.appearance[name]}
                isSelected={appearance.choice === name}
                onPress={() => appearance.setChoice(name)}
              />
            ))}
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text accessibilityRole="header" style={[Typography.heading, { color: theme.text }]}>
            {strings.categories.title}
          </Text>
          <Text style={[Typography.small, styles.hint, { color: theme.textSecondary }]}>
            {strings.categories.hint}
          </Text>

          {categories.map((category, index) => (
            <CategoryRow
              key={category.id}
              category={category}
              isFirst={index === 0}
              isLast={index === categories.length - 1}
              onRename={() => setEditing(category)}
              onMove={(step) => move(index, step)}
            />
          ))}

          <View style={styles.add}>
            <Button
              label={strings.categories.add}
              variant="secondary"
              onPress={() => setEditing('new')}
            />
          </View>
        </View>

        <Image
          source={require('@/assets/images/logo.webp')}
          accessibilityLabel={strings.settings.logo}
          resizeMode="contain"
          style={styles.logo}
        />
      </ScrollView>

      {editing && (
        <CategoryDialog
          title={renaming ? strings.categories.renameTitle : strings.categories.addTitle}
          category={renaming ?? undefined}
          otherCategories={categories.filter((category) => category.id !== renaming?.id)}
          onSave={(name) => (renaming ? rename(renaming.id, name) : add(name))}
          onDelete={(moveToId) => renaming && remove(renaming.id, moveToId)}
          onClose={() => setEditing(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: Spacing.medium,
    paddingTop: Spacing.large,
    gap: Spacing.large,
  },
  card: {
    padding: Spacing.large,
    paddingRight: Spacing.medium,
    borderWidth: 1,
    borderRadius: Radius.card,
  },
  hint: {
    marginTop: 4,
    marginBottom: Spacing.small,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: Spacing.small,
    gap: Spacing.small,
  },
  add: {
    marginTop: Spacing.large,
  },
  logo: {
    alignSelf: 'center',
    width: 200,
    height: 179,
    marginVertical: Spacing.medium,
  },
});
