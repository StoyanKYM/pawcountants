import { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { CategoryTotals, getFullBar } from '@/components/category-totals';
import { ExpenseForm } from '@/components/expense-form';
import { ExpenseRow } from '@/components/expense-row';
import { Page } from '@/components/page';
import { PeriodSwitcher } from '@/components/period-switcher';
import { Reminders } from '@/components/reminders';
import { Totals } from '@/components/totals';
import { Spacing, Typography } from '@/constants/theme';
import type { Expense } from '@/db/expenses';
import type { Recurring } from '@/db/recurring';
import { useCategories } from '@/hooks/use-categories';
import { useExpenses } from '@/hooks/use-expenses';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';
import { formatMonth } from '@/lib/dates';
import { getFollowingDate } from '@/lib/recurring';
import { summarize } from '@/lib/summary';

export default function HomeScreen() {
  const theme = useTheme();
  const { categories, add: addCategory } = useCategories();
  const { month, expenses, reminders, moveMonth, add, update, remove, answer, skip } =
    useExpenses();
  /** The expense being changed, 'new' while adding one, or null when the form is closed. */
  const [editing, setEditing] = useState<Expense | 'new' | null>(null);
  /** The reminder whose amount is being entered. */
  const [answering, setAnswering] = useState<Recurring | null>(null);

  const changing = editing === 'new' ? null : editing;
  const { spendingTotals, savingsTotals, spent, saved } = summarize(expenses ?? []);
  const fullBar = getFullBar(spendingTotals, savingsTotals);

  return (
    <>
      <Page
        mascot="fox"
        top={
          <PeriodSwitcher
            label={formatMonth(month)}
            previousLabel={strings.home.previousMonth}
            nextLabel={strings.home.nextMonth}
            onMove={moveMonth}
          />
        }
        hero={<Totals spent={expenses && spent} saved={saved} />}>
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
      </Page>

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
    </>
  );
}

const styles = StyleSheet.create({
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
