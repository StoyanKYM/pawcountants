import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { CategoryField } from '@/components/category-field';
import { DateField } from '@/components/date-field';
import { DeleteButton } from '@/components/delete-button';
import { DescriptionField } from '@/components/description-field';
import { Field, TextField } from '@/components/field';
import { FormScreen } from '@/components/form-screen';
import { PaymentField } from '@/components/payment-field';
import { SplitField } from '@/components/split-field';
import { Spacing, Typography } from '@/constants/theme';
import type { Category, NewCategory } from '@/db/categories';
import type { Expense, KnownExpense, NewExpense } from '@/db/expenses';
import { useFormAction } from '@/hooks/use-form-action';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';
import { formatDate, toDateText } from '@/lib/dates';
import { DEFAULT_CURRENCY, formatAmount, parseAmount, toAmountText } from '@/lib/money';
import type { Payment } from '@/lib/payment';
import { getRest } from '@/lib/split';

type ExpenseFormProps = {
  /** The expense to change. Leave out to add a new one. */
  expense?: Expense;
  /** What is already known about a new expense, from a reminder or a receipt. */
  draft?: Partial<NewExpense>;
  categories: Category[];
  onSave: (expense: NewExpense) => Promise<void>;
  /** Shows a Delete button at the end. */
  onDelete?: () => Promise<void>;
  /** Shows a button that skips the reminder. `nextDate` is when it comes back. */
  skip?: { nextDate: string; onSkip: () => Promise<void> };
  onAddCategory: (category: NewCategory) => Promise<number | undefined>;
  onClose: () => void;
};

/** The form for one expense, new or already saved. */
export function ExpenseForm({
  expense,
  draft,
  categories,
  onSave,
  onDelete,
  skip,
  onAddCategory,
  onClose,
}: ExpenseFormProps) {
  const theme = useTheme();
  const known: Partial<NewExpense> = expense ?? draft ?? {};
  const [amountText, setAmountText] = useState(known.amount ? toAmountText(known.amount) : '');
  const [description, setDescription] = useState(known.description ?? '');
  const [date, setDate] = useState(() => known.date ?? toDateText(new Date()));
  const [categoryId, setCategoryId] = useState(known.categoryId ?? null);
  const [parts, setParts] = useState(known.parts ?? []);
  /** Starts empty. The app never guesses how something was paid, only the user knows it. */
  const [paidWith, setPaidWith] = useState<Payment | null>(known.paidWith ?? null);
  /** Errors stay hidden until the first try to save. */
  const [showErrors, setShowErrors] = useState(false);
  const { isBusy, run } = useFormAction(onClose);

  const amount = parseAmount(amountText);
  const currency = known.currency ?? DEFAULT_CURRENCY;
  const isDescriptionMissing = description.trim() === '';
  const isSplitTooMuch = amount !== null && getRest(amount, parts) <= 0;

  /** Takes over a suggestion. An amount that the user typed stays. */
  function fillIn(known: KnownExpense) {
    setDescription(known.description);
    setCategoryId(known.categoryId);
    if (amountText.trim() === '') {
      setAmountText(toAmountText(known.amount));
    }
  }

  function getAmountError() {
    if (amount === null) {
      return strings.expenses.amountError;
    }
    return isSplitTooMuch ? strings.split.tooMuch(formatAmount(amount, currency)) : undefined;
  }

  function submit() {
    if (amount === null || isSplitTooMuch || isDescriptionMissing || categoryId === null) {
      setShowErrors(true);
      return;
    }

    const changed: NewExpense = {
      amount,
      currency,
      date,
      categoryId,
      description: description.trim(),
      paidWith,
      parts,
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
        error={showErrors ? getAmountError() : undefined}
        isLarge
        // With an amount already there, the keyboard would only hide the rest of the form.
        autoFocus={!known.amount}
        inputMode="decimal"
        placeholder={strings.expenses.amountHint}
        value={amountText}
        onChangeText={setAmountText}
        maxLength={10}
      />
      <DescriptionField
        value={description}
        error={showErrors && isDescriptionMissing ? strings.expenses.descriptionError : undefined}
        // The only thing that the first receipt from a shop does not say.
        autoFocus={!expense && !!known.amount && !known.description}
        onChange={setDescription}
        onPick={fillIn}
      />
      <Field label={strings.expenses.date}>
        <DateField label={strings.expenses.date} value={date} onChange={setDate} />
      </Field>
      <PaymentField value={paidWith} onChange={setPaidWith} />
      <CategoryField
        categories={categories}
        selectedId={categoryId}
        error={showErrors && categoryId === null ? strings.expenses.categoryError : undefined}
        onSelect={setCategoryId}
        onAdd={onAddCategory}
      />
      <SplitField
        amount={amount}
        currency={currency}
        parts={parts}
        mainCategoryId={categoryId}
        categories={categories}
        onChange={setParts}
        onAddCategory={onAddCategory}
      />
      {skip && (
        <View style={styles.skip}>
          <Button
            label={strings.reminders.skip}
            variant="secondary"
            disabled={isBusy}
            onPress={() => run(skip.onSkip, strings.reminders.skipFailed)}
          />
          <Text style={[Typography.small, styles.skipHint, { color: theme.textSecondary }]}>
            {strings.reminders.skipHint(formatDate(skip.nextDate))}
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
