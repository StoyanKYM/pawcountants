import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CategoryField } from '@/components/category-field';
import { DateField } from '@/components/date-field';
import { DeleteButton } from '@/components/delete-button';
import { Field, TextField } from '@/components/field';
import { FormScreen } from '@/components/form-screen';
import { OptionGroup } from '@/components/option-group';
import { PaymentField } from '@/components/payment-field';
import { Typography } from '@/constants/theme';
import type { Category, NewCategory } from '@/db/categories';
import type { NewRecurring, Recurring } from '@/db/recurring';
import { useFormAction } from '@/hooks/use-form-action';
import { useTheme } from '@/hooks/use-theme';
import { useToday } from '@/hooks/use-today';
import { strings } from '@/i18n';
import { formatDate, fromDateText } from '@/lib/dates';
import { DEFAULT_CURRENCY, parseAmount, toAmountText } from '@/lib/money';
import type { Payment } from '@/lib/payment';
import { getDue } from '@/lib/recurring';

type RecurringFormProps = {
  /** The one to change. Leave out to add a new one. */
  recurring?: Recurring;
  categories: Category[];
  onSave: (recurring: NewRecurring) => Promise<void>;
  /** Shows a Delete button at the end. */
  onDelete?: () => Promise<void>;
  onAddCategory: (category: NewCategory) => Promise<number | undefined>;
  onClose: () => void;
};

const text = strings.recurring;

/** The form for one recurring expense, new or already saved. */
export function RecurringForm({
  recurring,
  categories,
  onSave,
  onDelete,
  onAddCategory,
  onClose,
}: RecurringFormProps) {
  const theme = useTheme();
  const today = useToday();
  const [name, setName] = useState(recurring?.name ?? '');
  const [isFixed, setIsFixed] = useState(recurring?.amount !== null);
  const [amountText, setAmountText] = useState(
    recurring?.amount ? toAmountText(recurring.amount) : ''
  );
  const [everyMonths, setEveryMonths] = useState(recurring?.everyMonths ?? 1);
  /** Null until the user picks one. The saved date can move on while the form is open. */
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState(recurring?.categoryId ?? null);
  /** Rent and bills mostly go through a bank, so a new one starts with that. */
  const [paidWith, setPaidWith] = useState<Payment | null>(
    recurring ? (recurring.paidWith ?? null) : 'card'
  );
  /** Errors stay hidden until the first try to save. */
  const [showErrors, setShowErrors] = useState(false);
  const { isBusy, run } = useFormAction(onClose);

  const amount = isFixed ? parseAmount(amountText) : null;
  const isAmountMissing = isFixed && amount === null;
  const isNameMissing = name.trim() === '';
  const nextDate = pickedDate ?? recurring?.nextDate ?? today;

  // 28 February can stand for the 31st. That stays so until the user picks another date.
  const day =
    recurring && nextDate === recurring.nextDate
      ? recurring.day
      : fromDateText(nextDate).getDate();
  const schedule = { everyMonths, day, nextDate };

  /** Says what will happen, so that nobody is surprised by expenses that add themselves. */
  function getPlan() {
    const { due, nextDate: next } = getDue(schedule, today);
    const plan = isFixed
      ? text.fixedPlan(due.length, formatDate(next))
      : text.variesPlan(due.length, formatDate(next));
    return everyMonths === 1 && day > 28 ? `${plan} ${text.shortMonths}` : plan;
  }

  function submit() {
    if (isNameMissing || isAmountMissing || categoryId === null) {
      setShowErrors(true);
      return;
    }

    const changed: NewRecurring = {
      ...schedule,
      name: name.trim(),
      amount,
      currency: recurring?.currency ?? DEFAULT_CURRENCY,
      categoryId,
      paidWith,
    };
    run(() => onSave(changed), strings.saveFailed);
  }

  return (
    <FormScreen
      title={recurring ? text.editTitle : text.addTitle}
      isBusy={isBusy}
      onSave={submit}
      onClose={onClose}>
      <TextField
        label={text.name}
        error={showErrors && isNameMissing ? text.nameError : undefined}
        // When changing one, the keyboard would only hide the rest of it.
        autoFocus={!recurring}
        placeholder={text.nameHint}
        value={name}
        onChangeText={setName}
        maxLength={80}
      />
      {/* High up in the form, where the keyboard cannot cover it. */}
      {isFixed ? (
        <TextField
          label={strings.expenses.amount}
          error={showErrors && isAmountMissing ? strings.expenses.amountError : undefined}
          isLarge
          inputMode="decimal"
          placeholder={strings.expenses.amountHint}
          value={amountText}
          onChangeText={setAmountText}
          maxLength={10}
        />
      ) : (
        <Field label={strings.expenses.amount}>
          <View style={styles.askedFor}>
            <Text style={[Typography.body, { color: theme.textSecondary }]}>{text.askedFor}</Text>
          </View>
        </Field>
      )}
      <Field label={text.isFixed}>
        <OptionGroup
          options={[
            { label: text.fixed, value: true },
            { label: text.notFixed, value: false },
          ]}
          selected={isFixed}
          onSelect={setIsFixed}
        />
      </Field>
      <Field label={text.repeats}>
        <OptionGroup
          options={[1, 12].map((months) => ({ label: text.every(months), value: months }))}
          selected={everyMonths}
          onSelect={setEveryMonths}
        />
      </Field>
      <Field label={text.nextDate}>
        <DateField label={text.nextDate} value={nextDate} onChange={setPickedDate} />
        <Text
          testID="plan"
          accessibilityLiveRegion="polite"
          style={[Typography.small, { color: theme.textSecondary }]}>
          {getPlan()}
        </Text>
      </Field>
      <PaymentField value={paidWith} onChange={setPaidWith} />
      <CategoryField
        categories={categories}
        selectedId={categoryId}
        error={showErrors && categoryId === null ? strings.expenses.categoryError : undefined}
        onSelect={setCategoryId}
        onAdd={onAddCategory}
      />
      {recurring && onDelete && (
        <DeleteButton
          label={text.deleteThis}
          question={text.deleteTitle(recurring.name)}
          warning={text.deleteWarning}
          disabled={isBusy}
          onDelete={() => run(onDelete, strings.saveFailed)}
        />
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  // As high as the amount field it replaces, so that nothing below it moves.
  askedFor: {
    minHeight: 64,
    justifyContent: 'center',
  },
});
