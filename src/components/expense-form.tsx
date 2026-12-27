import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { CategoryField } from '@/components/category-field';
import { DateField } from '@/components/date-field';
import { DeleteButton } from '@/components/delete-button';
import { Field, TextField } from '@/components/field';
import { FormScreen } from '@/components/form-screen';
import { Spacing, Typography } from '@/constants/theme';
import type { Category, NewCategory } from '@/db/categories';
import type { Expense, NewExpense } from '@/db/expenses';
import type { Recurring } from '@/db/recurring';
import { useFormAction } from '@/hooks/use-form-action';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';
import { formatDate, toDateText } from '@/lib/dates';
import { DEFAULT_CURRENCY, formatAmount, parseAmount, toAmountText } from '@/lib/money';
import { getFollowingDate } from '@/lib/recurring';

type ExpenseFormProps = {
  /** The expense to change. Leave out to add a new one. */
  expense?: Expense;
  /** Fills in everything but the amount of a new expense. */
  reminder?: Recurring;
  categories: Category[];
  onSave: (expense: NewExpense) => Promise<void>;
  /** Shows a Delete button at the end. */
  onDelete?: () => Promise<void>;
  /** Shows a button that skips the reminder. */
  onSkip?: () => Promise<void>;
  onAddCategory: (category: NewCategory) => Promise<number | undefined>;
  onClose: () => void;
};

/** The form for one expense, new or already saved. */
export function ExpenseForm({
  expense,
  reminder,
  categories,
  onSave,
  onDelete,
  onSkip,
  onAddCategory,
  onClose,
}: ExpenseFormProps) {
  const theme = useTheme();
  const [amountText, setAmountText] = useState(expense ? toAmountText(expense.amount) : '');
  const [description, setDescription] = useState(expense?.description ?? reminder?.name ?? '');
  const [date, setDate] = useState(
    () => expense?.date ?? reminder?.nextDate ?? toDateText(new Date())
  );
  const [categoryId, setCategoryId] = useState(
    expense?.categoryId ?? reminder?.categoryId ?? null
  );
  /** Errors stay hidden until the first try to save. */
  const [showErrors, setShowErrors] = useState(false);
  const { isBusy, run } = useFormAction(onClose);

  const amount = parseAmount(amountText);

  function submit() {
    if (amount === null || categoryId === null) {
      setShowErrors(true);
      return;
    }

    const changed: NewExpense = {
      amount,
      currency: expense?.currency ?? reminder?.currency ?? DEFAULT_CURRENCY,
      date,
      categoryId,
      description: description.trim(),
    };
    run(() => onSave(changed), strings.expenses.saveFailed);
  }

  return (
    <FormScreen
      title={expense ? strings.expenses.editTitle : strings.expenses.addTitle}
      isBusy={isBusy}
      onSave={submit}
      onClose={onClose}>
      <TextField
        label={strings.expenses.amount}
        error={showErrors && amount === null ? strings.expenses.amountError : undefined}
        isLarge
        // When changing an expense, the keyboard would only hide the rest of it.
        autoFocus={!expense}
        inputMode="decimal"
        placeholder="0.00"
        value={amountText}
        onChangeText={setAmountText}
        maxLength={10}
      />
      <TextField
        label={strings.expenses.description}
        placeholder={strings.expenses.descriptionHint}
        value={description}
        onChangeText={setDescription}
        maxLength={80}
      />
      <Field label={strings.expenses.date}>
        <DateField label={strings.expenses.date} value={date} onChange={setDate} />
      </Field>
      <CategoryField
        categories={categories}
        selectedId={categoryId}
        error={showErrors && categoryId === null ? strings.expenses.categoryError : undefined}
        onSelect={setCategoryId}
        onAdd={onAddCategory}
      />
      {reminder && onSkip && (
        <View style={styles.skip}>
          <Button
            label={strings.reminders.skip}
            variant="secondary"
            disabled={isBusy}
            onPress={() => run(onSkip, strings.reminders.skipFailed)}
          />
          <Text style={[Typography.small, styles.skipHint, { color: theme.textSecondary }]}>
            {strings.reminders.skipHint(formatDate(getFollowingDate(reminder)))}
          </Text>
        </View>
      )}
      {expense && onDelete && (
        <DeleteButton
          label={strings.expenses.deleteThis}
          question={strings.expenses.deleteTitle(expense.description || expense.categoryName)}
          warning={strings.expenses.deleteWarning(
            formatAmount(expense.amount, expense.currency),
            formatDate(expense.date)
          )}
          disabled={isBusy}
          onDelete={() => run(onDelete, strings.expenses.deleteFailed)}
        />
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  skip: {
    marginTop: Spacing.large,
    gap: Spacing.small,
  },
  skipHint: {
    textAlign: 'center',
  },
});
