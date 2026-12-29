import { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AboutCard } from '@/components/about-card';
import { appearances, useAppearance } from '@/components/appearance-provider';
import { BackupCard } from '@/components/backup-card';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { CategoryDialog } from '@/components/category-dialog';
import { CategoryRow } from '@/components/category-row';
import { FeedbackCard } from '@/components/feedback-card';
import { LanguageCard } from '@/components/language-card';
import { OptionGroup } from '@/components/option-group';
import { RecurringCard } from '@/components/recurring-card';
import { Spacing, Typography } from '@/constants/theme';
import type { Category } from '@/db/categories';
import { useCategories } from '@/hooks/use-categories';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';

export default function SettingsScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const appearance = useAppearance();
  const { categories, reload, add, update, remove, move } = useCategories();
  /** The category being changed, 'new' while adding one, or null when the dialog is closed. */
  const [editing, setEditing] = useState<Category | 'new' | null>(null);

  const changing = editing === 'new' ? null : editing;

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={1.3}
          style={[Typography.display, { color: theme.text }]}>
          {strings.settings.title}
        </Text>

        <Card title={strings.appearance.title} hint={strings.appearance.hint}>
          <OptionGroup
            options={appearances.map((name) => ({ label: strings.appearance[name], value: name }))}
            selected={appearance.choice}
            onSelect={appearance.setChoice}
          />
        </Card>

        <LanguageCard />

        <RecurringCard categories={categories} onAddCategory={add} onChange={reload} />

        <Card title={strings.categories.title} hint={strings.categories.hint}>
          {categories.map((category, index) => (
            <CategoryRow
              key={category.id}
              category={category}
              isFirst={index === 0}
              isLast={index === categories.length - 1}
              onEdit={() => setEditing(category)}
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
        </Card>

        <BackupCard />

        <FeedbackCard />

        <AboutCard />

        <Image
          source={require('@/assets/images/logo.webp')}
          accessibilityLabel={strings.settings.logo}
          resizeMode="contain"
          style={styles.logo}
        />
      </ScrollView>

      {editing && (
        <CategoryDialog
          title={changing ? strings.categories.editTitle : strings.categories.addTitle}
          category={changing ?? undefined}
          otherCategories={categories.filter((category) => category.id !== changing?.id)}
          onSave={(category) => (changing ? update(changing.id, category) : add(category))}
          onDelete={(moveToId) => changing && remove(changing.id, moveToId)}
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
  add: {
    marginTop: Spacing.medium,
  },
  logo: {
    alignSelf: 'center',
    width: 200,
    height: 179,
    marginVertical: Spacing.medium,
  },
});
