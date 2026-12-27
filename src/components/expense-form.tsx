import { useRef, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { CategoryDialog } from '@/components/category-dialog';
import { CategoryPicker } from '@/components/category-picker';
import { DateField } from '@/components/date-field';
import { Dialog, DialogButton, DialogButtons } from '@/components/dialog';
import { Radius, Spacing, Typography } from '@/constants/theme';
import type { Category } from '@/db/categories';
import type { Expense, NewExpense } from '@/db/expenses';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';
import { formatDate, toDateText } from '@/lib/dates';
import { DEFAULT_CURRENCY, formatAmount, parseAmount, toAmountText } from '@/lib/money';

type ExpenseFormProps = {
  /** The expense to change. Leave out to add a new one. */
  expense?: Expense;
  categories: Category[];
  onSave: (expense: NewExpense) => Promise<void>;
  /** Shows a Delete button at the end. */
  onDelete?: () => Promise<void>;
  /** Gives the id of the new category, or undefined if it could not be saved. */
  onAddCategory: (name: string) => Promise<number | undefined>;
  onClose: () => void;
};

/** A full-screen form for one expense, new or already saved. */
export function ExpenseForm({
  expense,
  categories,
  onSave,
  onDelete,
  onAddCategory,
  onClose,
}: ExpenseFormProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [amountText, setAmountText] = useState(expense ? toAmountText(expense.amount) : '');
  const [description, setDescription] = useState(expense?.description ?? '');
  const [date, setDate] = useState(() => expense?.date ?? toDateText(new Date()));
  const [categoryId, setCategoryId] = useState(expense?.categoryId ?? null);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  /** Errors stay hidden until the first try to save. */
  const [showErrors, setShowErrors] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  /** Changes at once, unlike state, so a very quick second tap does nothing. */
  const hasStarted = useRef(false);

  const amount = parseAmount(amountText);

  /** The new category is selected at once, because that is why the user adds it here. */
  async function addCategory(name: string) {
    const id = await onAddCategory(name);
    if (id !== undefined) {
      setCategoryId(id);
    }
  }

  /** Saves or deletes, then closes the form. After an error it stays open, so nothing is lost. */
  async function run(action: () => Promise<void>, errorMessage: string) {
    if (hasStarted.current) {
      return;
    }

    hasStarted.current = true;
    setIsBusy(true);
    try {
      await action();
      onClose();
    } catch {
      hasStarted.current = false;
      setIsBusy(false);
      Alert.alert(errorMessage);
    }
  }

  function submit() {
    if (amount === null || categoryId === null) {
      setShowErrors(true);
      return;
    }

    const changed: NewExpense = {
      amount,
      currency: expense?.currency ?? DEFAULT_CURRENCY,
      date,
      categoryId,
      description: description.trim(),
    };
    run(() => onSave(changed), strings.expenses.saveFailed);
  }

  const inputStyle = [
    Typography.body,
    styles.input,
    { color: theme.text, backgroundColor: theme.card, borderColor: theme.fieldBorder },
  ];
  const labelStyle = [Typography.smallLabel, styles.label, { color: theme.text }];
  const errorStyle = [Typography.small, styles.error, { color: theme.danger }];

  return (
    <Modal animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View
        style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
        {/* Save is at the top, where the keyboard cannot cover it. */}
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <Pressable accessibilityRole="button" onPress={onClose} style={styles.headerButton}>
            <Text style={[Typography.label, { color: theme.textSecondary }]}>
              {strings.expenses.cancel}
            </Text>
          </Pressable>
          <Button label={strings.expenses.save} disabled={isBusy} onPress={submit} />
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + Spacing.large },
          ]}>
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={1.3}
            style={[Typography.display, styles.title, { color: theme.accent }]}>
            {expense ? strings.expenses.editTitle : strings.expenses.addTitle}
          </Text>

          <Text style={labelStyle}>{strings.expenses.amount}</Text>
          <TextInput
            // When changing an expense, the keyboard would only hide the rest of it.
            autoFocus={!expense}
            accessibilityLabel={strings.expenses.amount}
            inputMode="decimal"
            placeholder="0.00"
            placeholderTextColor={theme.textSecondary}
            value={amountText}
            onChangeText={setAmountText}
            maxLength={10}
            style={[inputStyle, styles.amount]}
          />
          {showErrors && amount === null && (
            <Text accessibilityLiveRegion="polite" style={errorStyle}>
              {strings.expenses.amountError}
            </Text>
          )}

          <Text style={labelStyle}>{strings.expenses.description}</Text>
          <TextInput
            accessibilityLabel={strings.expenses.description}
            placeholder={strings.expenses.descriptionHint}
            placeholderTextColor={theme.textSecondary}
            value={description}
            onChangeText={setDescription}
            maxLength={80}
            style={inputStyle}
          />

          <Text style={labelStyle}>{strings.expenses.date}</Text>
          <DateField value={date} onChange={setDate} />

          <Text style={labelStyle}>{strings.expenses.category}</Text>
          {showErrors && categoryId === null && (
            <Text accessibilityLiveRegion="polite" style={[errorStyle, styles.categoryError]}>
              {strings.expenses.categoryError}
            </Text>
          )}
          <CategoryPicker
            categories={categories}
            selectedId={categoryId}
            onSelect={setCategoryId}
            onAdd={() => setIsAddingCategory(true)}
          />

          {onDelete && (
            <View style={styles.delete}>
              <Button
                label={strings.expenses.deleteThis}
                variant="danger"
                disabled={isBusy}
                onPress={() => setIsConfirmingDelete(true)}
              />
            </View>
          )}
        </ScrollView>
      </View>

      {isAddingCategory && (
        <CategoryDialog
          title={strings.categories.addTitle}
          otherCategories={categories}
          onSave={addCategory}
          onClose={() => setIsAddingCategory(false)}
        />
      )}

      {expense && onDelete && isConfirmingDelete && (
        <Dialog
          title={strings.expenses.deleteTitle(expense.description || expense.categoryName)}
          onClose={() => setIsConfirmingDelete(false)}>
          <Text style={[Typography.body, { color: theme.textSecondary }]}>
            {strings.expenses.deleteWarning(
              formatAmount(expense.amount, expense.currency),
              formatDate(expense.date)
            )}
          </Text>
          <DialogButtons>
            <DialogButton
              label={strings.expenses.cancel}
              color={theme.textSecondary}
              onPress={() => setIsConfirmingDelete(false)}
            />
            <DialogButton
              label={strings.expenses.delete}
              color={theme.danger}
              onPress={() => {
                setIsConfirmingDelete(false);
                run(onDelete, strings.expenses.deleteFailed);
              }}
            />
          </DialogButtons>
        </Dialog>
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
    justifyContent: 'space-between',
    paddingRight: Spacing.medium,
    paddingVertical: Spacing.small,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerButton: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: Spacing.medium,
  },
  content: {
    padding: Spacing.medium,
    paddingTop: 0,
  },
  title: {
    marginTop: Spacing.medium,
  },
  label: {
    marginTop: Spacing.large,
    marginBottom: Spacing.small,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: Spacing.medium,
    borderWidth: 1,
    borderRadius: Radius.field,
    // The line height would push the typed text off center on Android.
    lineHeight: undefined,
  },
  amount: {
    minHeight: 64,
    fontFamily: Typography.heading.fontFamily,
    fontSize: 28,
  },
  error: {
    marginTop: Spacing.small,
  },
  delete: {
    marginTop: Spacing.large * 2,
  },
  categoryError: {
    marginTop: 0,
    marginBottom: Spacing.small,
  },
});
