import { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { CategoryTotals } from '@/components/category-totals';
import { ExpenseForm } from '@/components/expense-form';
import { ExpenseRow } from '@/components/expense-row';
import { IconButton } from '@/components/icon-button';
import { Mascot } from '@/components/mascot';
import { Reminders } from '@/components/reminders';
import { Sky } from '@/components/sky';
import { Radius, Spacing, Typography } from '@/constants/theme';
import type { Expense } from '@/db/expenses';
import type { Recurring } from '@/db/recurring';
import { useCategories } from '@/hooks/use-categories';
import { useExpenses } from '@/hooks/use-expenses';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';
import { formatMonth } from '@/lib/dates';
import { DEFAULT_CURRENCY, formatAmount } from '@/lib/money';
import { getFollowingDate } from '@/lib/recurring';
import { summarize } from '@/lib/summary';

export default function HomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { categories, add: addCategory } = useCategories();
  const { month, expenses, reminders, moveMonth, add, update, remove, answer, skip } =
    useExpenses();
  /** The expense being changed, 'new' while adding one, or null when the form is closed. */
  const [editing, setEditing] = useState<Expense | 'new' | null>(null);
  /** The reminder whose amount is being entered. */
  const [answering, setAnswering] = useState<Recurring | null>(null);

  const changing = editing === 'new' ? null : editing;
  const { spendingTotals, savingsTotals, spent, saved } = summarize(expenses ?? []);
  const fullBar = Math.max(...[...spendingTotals, ...savingsTotals].map(({ total }) => total));

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <Sky style={[styles.hero, { paddingTop: insets.top + Spacing.small }]}>
        <View style={styles.months}>
          <IconButton
            icon={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }}
            label={strings.home.previousMonth}
            onPress={() => moveMonth(-1)}
          />
          <Text
            accessibilityRole="header"
            accessibilityLiveRegion="polite"
            maxFontSizeMultiplier={1.3}
            style={[Typography.heading, { color: theme.text }]}>
            {formatMonth(month)}
          </Text>
          <IconButton
            icon={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
            label={strings.home.nextMonth}
            onPress={() => moveMonth(1)}
          />
        </View>

        <View style={styles.summary}>
          <View style={styles.totals}>
            <Text style={[Typography.label, { color: theme.text }]}>{strings.home.spent}</Text>
            <Text
              testID="spent"
              numberOfLines={1}
              adjustsFontSizeToFit
              maxFontSizeMultiplier={1.1}
              style={[Typography.display, { color: theme.text }]}>
              {expenses ? formatAmount(spent, DEFAULT_CURRENCY) : ' '}
            </Text>
            {saved > 0 && (
              <Text testID="saved" style={[Typography.label, { color: theme.text }]}>
                {strings.home.saved(formatAmount(saved, DEFAULT_CURRENCY))}
              </Text>
            )}
          </View>
          <Mascot name="fox" height={130} />
        </View>
      </Sky>

      <View style={[styles.sheet, { backgroundColor: theme.background }]}>
        <FlatList
          // A new list for every month, so that it always starts at the top.
          key={month}
          data={expenses}
          keyExtractor={(expense) => String(expense.id)}
          renderItem={({ item }) => <ExpenseRow expense={item} onPress={() => setEditing(item)} />}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            reminders.length > 0 || expenses?.length ? (
              <View style={styles.sections}>
                {reminders.length > 0 && (
                  <Reminders reminders={reminders} onAnswer={setAnswering} />
                )}
                {spendingTotals.length > 0 && (
                  <CategoryTotals
                    title={strings.home.byCategory}
                    totals={spendingTotals}
                    fullBar={fullBar}
                  />
                )}
                {savingsTotals.length > 0 && (
                  <CategoryTotals
                    title={strings.home.savings}
                    totals={savingsTotals}
                    fullBar={fullBar}
                  />
                )}
                {expenses && expenses.length > 0 && (
                  <View>
                    <Text
                      accessibilityRole="header"
                      style={[Typography.heading, { color: theme.text }]}>
                      {strings.home.all}
                    </Text>
                    <Text style={[Typography.small, { color: theme.textSecondary }]}>
                      {strings.home.hint}
                    </Text>
                  </View>
                )}
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            expenses ? (
              <Text style={[Typography.body, styles.empty, { color: theme.textSecondary }]}>
                {strings.home.empty(formatMonth(month))}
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
          onDelete={changing ? () => remove(changing) : undefined}
          onAddCategory={addCategory}
          onClose={() => setEditing(null)}
        />
      )}
      {answering && (
        <ExpenseForm
          draft={{
            description: answering.name,
            currency: answering.currency,
            date: answering.nextDate,
            categoryId: answering.categoryId,
          }}
          categories={categories}
          onSave={(expense) => answer(answering, expense)}
          skip={{ nextDate: getFollowingDate(answering), onSkip: () => skip(answering) }}
          onAddCategory={addCategory}
          onClose={() => setAnswering(null)}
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
    // The sheet covers this much of the sky, so the fox stands on its edge.
    paddingBottom: Radius.sheet - 6,
  },
  months: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // With the space inside the buttons, the arrows line up with the text below.
    paddingHorizontal: Spacing.large - 16,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.large,
    gap: Spacing.small,
  },
  totals: {
    flex: 1,
    alignSelf: 'center',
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
  sections: {
    gap: Spacing.large + Spacing.small,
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
