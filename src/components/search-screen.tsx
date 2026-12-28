import { useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExpenseForm } from '@/components/expense-form';
import { ExpenseRow } from '@/components/expense-row';
import { Radius, Spacing, Typography } from '@/constants/theme';
import type { Category, NewCategory } from '@/db/categories';
import type { Expense, NewExpense } from '@/db/expenses';
import { useSearch } from '@/hooks/use-search';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';
import { DEFAULT_CURRENCY, formatAmount } from '@/lib/money';
import { summarize } from '@/lib/summary';

type SearchScreenProps = {
  categories: Category[];
  onUpdate: (id: number, expense: NewExpense) => Promise<void>;
  onDelete: (expense: Expense) => Promise<void>;
  onAddCategory: (category: NewCategory) => Promise<number | undefined>;
  onClose: () => void;
};

const text = strings.search;

/** Covers the whole screen, and finds expenses in all months. A tap on one opens it. */
export function SearchScreen({
  categories,
  onUpdate,
  onDelete,
  onAddCategory,
  onClose,
}: SearchScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { query, setQuery, found, isDone, reload } = useSearch();
  /** The found expense that is open. */
  const [editing, setEditing] = useState<Expense | null>(null);

  /** For example "3 expenses" and "Spent €165.00". Savings are never added to spending. */
  function getSummary() {
    const { spent, saved } = summarize(found);
    return [
      text.found(found.length),
      spent > 0 && `${strings.home.spent} ${formatAmount(spent, DEFAULT_CURRENCY)}`,
      saved > 0 && strings.home.saved(formatAmount(saved, DEFAULT_CURRENCY)),
    ]
      .filter(Boolean)
      .join(' · ');
  }

  function getMessage() {
    if (!isDone) {
      return text.hint;
    }
    return found.length > 0 ? getSummary() : text.nothing(query.trim());
  }

  return (
    <Modal
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior="padding"
        style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <TextInput
            autoFocus
            accessibilityLabel={text.field}
            placeholder={text.field}
            placeholderTextColor={theme.textSecondary}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            maxLength={80}
            style={[
              Typography.body,
              styles.input,
              { color: theme.text, backgroundColor: theme.card, borderColor: theme.fieldBorder },
            ]}
          />
          <Pressable accessibilityRole="button" onPress={onClose} style={styles.close}>
            <Text style={[Typography.label, { color: theme.textSecondary }]}>{text.close}</Text>
          </Pressable>
        </View>
        <Text
          testID="found"
          accessibilityLiveRegion="polite"
          style={[Typography.small, styles.message, { color: theme.textSecondary }]}>
          {getMessage()}
        </Text>
        <FlatList
          data={found}
          keyExtractor={(expense) => String(expense.id)}
          renderItem={({ item }) => <ExpenseRow expense={item} onPress={() => setEditing(item)} />}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + Spacing.large },
          ]}
        />
      </KeyboardAvoidingView>

      {editing && (
        <ExpenseForm
          expense={editing}
          categories={categories}
          onSave={async (expense) => {
            await onUpdate(editing.id, expense);
            await reload();
          }}
          onDelete={async () => {
            await onDelete(editing);
            await reload();
          }}
          onAddCategory={onAddCategory}
          onClose={() => setEditing(null)}
        />
      )}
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
    paddingLeft: Spacing.medium,
    paddingVertical: Spacing.small,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    paddingHorizontal: Spacing.medium,
    borderWidth: 1,
    borderRadius: Radius.field,
    // The line height would push the typed text off center on Android.
    lineHeight: undefined,
  },
  close: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: Spacing.medium,
  },
  message: {
    paddingHorizontal: Spacing.large,
    paddingTop: Spacing.medium,
    paddingBottom: Spacing.small,
  },
  list: {
    paddingHorizontal: Spacing.large,
  },
});
