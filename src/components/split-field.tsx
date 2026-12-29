import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Field } from '@/components/field';
import { ListRow } from '@/components/list-row';
import { PartForm } from '@/components/part-form';
import { Typography } from '@/constants/theme';
import type { Category, NewCategory } from '@/db/categories';
import type { NewPart } from '@/db/expenses';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';
import { formatAmount } from '@/lib/money';
import { getRest } from '@/lib/split';

type SplitFieldProps = {
  /** The whole amount of the expense, or null while it is not filled in correctly. */
  amount: number | null;
  currency: string;
  parts: NewPart[];
  /** The category of the expense itself, or null before one is chosen. It gets the rest. */
  mainCategoryId: number | null;
  categories: Category[];
  onChange: (parts: NewPart[]) => void;
  onAddCategory: (category: NewCategory) => Promise<number | undefined>;
};

const text = strings.split;

/** Moves parts of an expense to other categories, like a gift on a supermarket receipt. */
export function SplitField({
  amount,
  currency,
  parts,
  mainCategoryId,
  categories,
  onChange,
  onAddCategory,
}: SplitFieldProps) {
  const theme = useTheme();
  /** The place of the part being changed. A new one goes last. Null when the form is closed. */
  const [editing, setEditing] = useState<number | null>(null);

  const changing = editing === null ? undefined : parts[editing];
  const mainCategory = categories.find(({ id }) => id === mainCategoryId);
  const others = parts.filter((part) => part !== changing);
  const rest = amount === null ? null : getRest(amount, parts);
  const isTooMuch = rest !== null && rest <= 0;
  /** Another part takes at least one cent, and one more has to stay. */
  const hasRoom = rest === null || rest > 1;

  if (parts.length === 0 && !hasRoom) {
    return null;
  }

  return (
    <Field
      label={text.title}
      error={isTooMuch && amount ? text.tooMuch(formatAmount(amount, currency)) : undefined}>
      {parts.length > 0 && (
        <View>
          {rest !== null && !isTooMuch && (
            <View accessibilityLiveRegion="polite">
              {mainCategory ? (
                <ListRow
                  color={mainCategory.color}
                  title={mainCategory.name}
                  details={text.rest}
                  value={formatAmount(rest, currency)}
                />
              ) : (
                <Text style={[Typography.small, { color: theme.textSecondary }]}>
                  {text.restWithoutCategory(formatAmount(rest, currency))}
                </Text>
              )}
            </View>
          )}
          {parts.map((part, index) => {
            const category = categories.find(({ id }) => id === part.categoryId);
            return (
              category && (
                <ListRow
                  key={index}
                  color={category.color}
                  title={category.name}
                  value={formatAmount(part.amount, currency)}
                  accessibilityHint={text.editHint}
                  onPress={() => setEditing(index)}
                />
              )
            );
          })}
        </View>
      )}
      {hasRoom && (
        <Button
          label={parts.length > 0 ? text.add : text.start}
          variant="secondary"
          onPress={() => setEditing(parts.length)}
        />
      )}

      {editing !== null && (
        <PartForm
          part={changing}
          limit={amount === null ? null : getRest(amount, others)}
          mainCategory={mainCategory?.name}
          currency={currency}
          categories={categories}
          onSave={(part) =>
            onChange(
              changing
                ? parts.map((old, index) => (index === editing ? part : old))
                : [...parts, part]
            )
          }
          onRemove={changing ? () => onChange(others) : undefined}
          onAddCategory={onAddCategory}
          onClose={() => setEditing(null)}
        />
      )}
    </Field>
  );
}
