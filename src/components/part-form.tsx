import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { CategoryField } from '@/components/category-field';
import { TextField } from '@/components/field';
import { FormScreen } from '@/components/form-screen';
import { Spacing, Typography } from '@/constants/theme';
import type { Category, NewCategory } from '@/db/categories';
import type { NewPart } from '@/db/expenses';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';
import { formatAmount, parseAmount, toAmountText } from '@/lib/money';

type PartFormProps = {
  /** The part to change. Leave out to add a new one. */
  part?: NewPart;
  /** The part must be less than this, or null when the whole amount is not known yet. */
  limit: number | null;
  /** The category that gets the rest, when it is already chosen. */
  mainCategory?: Category;
  currency: string;
  categories: Category[];
  onSave: (part: NewPart) => void;
  /** Shows a button that removes the part. */
  onRemove?: () => void;
  onAddCategory: (category: NewCategory) => Promise<number | undefined>;
  onClose: () => void;
};

const text = strings.split;

/** The form for one part of an expense. Nothing is saved before the expense itself is. */
export function PartForm({
  part,
  limit,
  mainCategory,
  currency,
  categories,
  onSave,
  onRemove,
  onAddCategory,
  onClose,
}: PartFormProps) {
  const theme = useTheme();
  const [amountText, setAmountText] = useState(part ? toAmountText(part.amount) : '');
  const [categoryId, setCategoryId] = useState(part?.categoryId ?? null);
  /** Errors stay hidden until the first try to save. */
  const [showErrors, setShowErrors] = useState(false);

  const amount = parseAmount(amountText);
  const isAmountRight = amount !== null && (limit === null || amount < limit);

  function submit() {
    if (!isAmountRight || categoryId === null) {
      setShowErrors(true);
      return;
    }
    onSave({ amount, categoryId });
    onClose();
  }

  function getAmountError() {
    if (!showErrors || isAmountRight) {
      return undefined;
    }
    if (limit === null) {
      return strings.expenses.amountError;
    }
    return limit > 1
      ? text.amountError(formatAmount(limit, currency), mainCategory?.name)
      : text.noRoom;
  }

  return (
    <FormScreen
      title={part ? text.editTitle : text.addTitle}
      saveLabel={text.done}
      onSave={submit}
      onClose={onClose}>
      <TextField
        label={text.amount}
        error={getAmountError()}
        isLarge
        autoFocus={!part}
        inputMode="decimal"
        placeholder={strings.expenses.amountHint}
        value={amountText}
        onChangeText={setAmountText}
        maxLength={10}
      />
      <CategoryField
        categories={categories}
        selectedId={categoryId}
        // It gets the rest anyway. It stays when this part is already in it.
        hiddenId={mainCategory?.id === part?.categoryId ? undefined : mainCategory?.id}
        error={showErrors && categoryId === null ? strings.expenses.categoryError : undefined}
        onSelect={setCategoryId}
        onAdd={onAddCategory}
      />
      {onRemove && (
        <View style={styles.remove}>
          <Button
            label={text.remove}
            variant="secondary"
            onPress={() => {
              onRemove();
              onClose();
            }}
          />
          <Text style={[Typography.small, styles.hint, { color: theme.textSecondary }]}>
            {text.removeHint}
          </Text>
        </View>
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  remove: {
    marginTop: Spacing.large,
    gap: Spacing.small,
  },
  hint: {
    textAlign: 'center',
  },
});
