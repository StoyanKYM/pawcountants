import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { BackupReminder } from '@/components/backup-reminder';
import { Button } from '@/components/button';
import { CategoryTotals, getFullBar } from '@/components/category-totals';
import { ExpenseForm } from '@/components/expense-form';
import { ExpenseRow } from '@/components/expense-row';
import { IconButton } from '@/components/icon-button';
import { Page } from '@/components/page';
import { PeriodSwitcher } from '@/components/period-switcher';
import { Reminders } from '@/components/reminders';
import { ReviewCard } from '@/components/review-card';
import { SearchScreen } from '@/components/search-screen';
import { Totals } from '@/components/totals';
import { Spacing, Typography } from '@/constants/theme';
import type { Expense } from '@/db/expenses';
import type { Recurring } from '@/db/recurring';
import { useBackup } from '@/hooks/use-backup';
import { useCategories } from '@/hooks/use-categories';
import { useExpenses } from '@/hooks/use-expenses';
import { useReview } from '@/hooks/use-review';
import { useTheme } from '@/hooks/use-theme';
import { useToday } from '@/hooks/use-today';
import { strings } from '@/i18n';
import { formatMonth, formatMonthName, toMonthText } from '@/lib/dates';
import { getFollowingDate } from '@/lib/recurring';
import { summarize } from '@/lib/summary';

export default function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const today = useToday();
  const { categories, add: addCategory } = useCategories();
  const { month, expenses, reminders, moveMonth, add, update, remove, answer, skip } =
    useExpenses();
  const backup = useBackup();
  const review = useReview();
  /** The expense being changed, 'new' while adding one, or null when the form is closed. */
  const [editing, setEditing] = useState<Expense | 'new' | null>(null);
  /** The reminder whose amount is being entered. */
  const [answering, setAnswering] = useState<Recurring | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const changing = editing === 'new' ? null : editing;
  const { spendingTotals, savingsTotals, spent, saved } = summarize(expenses ?? []);
  const fullBar = getFullBar(spendingTotals, savingsTotals);

  /** The current month says how to start. In any other month nothing is missing. */
  function getEmptyMonth() {
    if (month !== toMonthText(today)) {
      return (
        <Text style={[Typography.body, styles.empty, { color: theme.textSecondary }]}>
          {strings.home.empty(formatMonth(month))}
        </Text>
      );
    }
    return (
      <View style={styles.first}>
        <Text style={[Typography.heading, styles.centered, { color: theme.text }]}>
          {strings.home.first(formatMonthName(month))}
        </Text>
        <Text style={[Typography.body, styles.centered, { color: theme.textSecondary }]}>
          {strings.home.firstHint}
        </Text>
        <Button
          label={strings.home.scan}
          variant="secondary"
          onPress={() => router.navigate('/scan')}
        />
      </View>
    );
  }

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
            backup.isDue || review.isDue || reminders.length > 0 || expenses?.length ? (
              <View style={styles.sections}>
                {backup.isDue && (
                  <BackupReminder
                    isBusy={backup.isBusy}
                    onSave={backup.save}
                    onPostpone={backup.postpone}
                  />
                )}
                {reminders.length > 0 && (
                  <Reminders reminders={reminders} onAnswer={setAnswering} />
                )}
                {review.isDue && <ReviewCard onOpen={review.open} onPostpone={review.postpone} />}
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
          ListEmptyComponent={expenses && getEmptyMonth()}
        />
        <View style={styles.actions}>
          <View style={styles.add}>
            <Button label={strings.expenses.add} onPress={() => setEditing('new')} />
          </View>
          <IconButton
            icon={{ android: 'search', web: 'search' }}
            label={strings.search.open}
            isOutlined
            onPress={() => setIsSearching(true)}
          />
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
      {isSearching && (
        <SearchScreen
          categories={categories}
          onUpdate={update}
          onDelete={remove}
          onAddCategory={addCategory}
          onClose={() => setIsSearching(false)}
        />
      )}
      {answering && (
        <ExpenseForm
          draft={{
            description: answering.name,
            currency: answering.currency,
            date: answering.nextDate,
            categoryId: answering.categoryId,
            paidWith: answering.paidWith,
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
  first: {
    margin: 'auto',
    paddingVertical: Spacing.large,
    alignItems: 'center',
    gap: Spacing.medium,
  },
  centered: {
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.large,
    paddingVertical: Spacing.medium,
    gap: Spacing.small,
  },
  add: {
    flex: 1,
  },
});
