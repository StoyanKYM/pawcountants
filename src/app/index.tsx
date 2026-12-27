import { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ExpenseForm } from '@/components/expense-form';
import { ExpenseRow } from '@/components/expense-row';
import { Mascot } from '@/components/mascot';
import { Sky } from '@/components/sky';
import { Radius, Spacing, Typography } from '@/constants/theme';
import type { Expense } from '@/db/expenses';
import { useCategories } from '@/hooks/use-categories';
import { useExpenses } from '@/hooks/use-expenses';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';

export default function HomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { categories, add: addCategory } = useCategories();
  const { expenses, add, update, remove } = useExpenses();
  /** The expense being changed, 'new' while adding one, or null when the form is closed. */
  const [editing, setEditing] = useState<Expense | 'new' | null>(null);

  const changing = editing === 'new' ? null : editing;

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <Sky style={[styles.hero, { paddingTop: insets.top + Spacing.medium }]}>
        <View style={styles.heroText}>
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={1.1}
            style={[Typography.display, { color: theme.text }]}>
            {strings.home.heading}
          </Text>
          <Text style={[Typography.small, { color: theme.text }]}>{strings.home.subtitle}</Text>
        </View>
        <Mascot name="fox" height={150} />
      </Sky>

      <View style={[styles.sheet, { backgroundColor: theme.background }]}>
        <FlatList
          data={expenses}
          keyExtractor={(expense) => String(expense.id)}
          renderItem={({ item }) => <ExpenseRow expense={item} onPress={() => setEditing(item)} />}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            expenses?.length ? (
              <>
                <Text accessibilityRole="header" style={[Typography.heading, { color: theme.text }]}>
                  {strings.home.recent}
                </Text>
                <Text style={[Typography.small, { color: theme.textSecondary }]}>
                  {strings.home.hint}
                </Text>
              </>
            ) : undefined
          }
          ListEmptyComponent={
            expenses ? (
              <Text style={[Typography.body, styles.empty, { color: theme.textSecondary }]}>
                {strings.home.empty}
              </Text>
            ) : undefined
          }
        />
        <View style={styles.add}>
          <Button label={strings.expenses.add} onPress={() => setEditing('new')} />
        </View>
      </View>

      {editing && (
        <ExpenseForm
          expense={changing ?? undefined}
          categories={categories}
          onSave={(expense) => (changing ? update(changing.id, expense) : add(expense))}
          onDelete={changing ? () => remove(changing.id) : undefined}
          onAddCategory={addCategory}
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
  hero: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.large,
    // The sheet covers this much of the sky, so the fox stands on its edge.
    paddingBottom: Radius.sheet - 6,
    gap: Spacing.small,
  },
  heroText: {
    flex: 1,
    alignSelf: 'center',
    gap: Spacing.small,
  },
  sheet: {
    flex: 1,
    marginTop: -Radius.sheet,
    borderTopLeftRadius: Radius.sheet,
    borderTopRightRadius: Radius.sheet,
    overflow: 'hidden',
  },
  list: {
    flexGrow: 1,
    padding: Spacing.large,
    paddingBottom: Spacing.small,
  },
  empty: {
    margin: 'auto',
    textAlign: 'center',
  },
  add: {
    paddingHorizontal: Spacing.large,
    paddingVertical: Spacing.medium,
  },
});
