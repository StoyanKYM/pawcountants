import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { RecurringForm } from '@/components/recurring-form';
import { Spacing } from '@/constants/theme';
import type { Category, NewCategory } from '@/db/categories';
import type { Recurring } from '@/db/recurring';
import { useRecurring } from '@/hooks/use-recurring';
import { useToday } from '@/hooks/use-today';
import { strings } from '@/i18n';
import { formatShortDate } from '@/lib/dates';
import { formatAmount } from '@/lib/money';

type RecurringCardProps = {
  categories: Category[];
  onAddCategory: (category: NewCategory) => Promise<number | undefined>;
  /** Runs after a change, because the categories count their recurring expenses. */
  onChange: () => Promise<void>;
};

/** The recurring expenses in Settings: a list, and a form to add or change one. */
export function RecurringCard({ categories, onAddCategory, onChange }: RecurringCardProps) {
  const today = useToday();
  const { recurring, add, update, remove } = useRecurring(categories, onChange);
  /** The one being changed, 'new' while adding one, or null when the form is closed. */
  const [editing, setEditing] = useState<Recurring | 'new' | null>(null);

  // A new day can move the next payment while the form is open, so take it from the list.
  // Right after a delete it is no longer there, and the form is about to close.
  const changing =
    editing === null || editing === 'new'
      ? null
      : (recurring.find(({ id }) => id === editing.id) ?? editing);

  /** "Every month · next 5 Jan 2027", or "waiting" while Home asks for the amount. */
  function getDetails({ everyMonths, nextDate }: Recurring) {
    const next =
      nextDate <= today
        ? strings.recurring.waiting
        : strings.recurring.next(formatShortDate(nextDate, today));
    return `${strings.recurring.every(everyMonths)} · ${next}`;
  }

  return (
    <Card title={strings.recurring.title} hint={strings.recurring.hint}>
      {recurring.map((item) => (
        <ListRow
          key={item.id}
          color={item.categoryColor}
          title={item.name}
          details={getDetails(item)}
          value={
            item.amount === null
              ? strings.recurring.varies
              : formatAmount(item.amount, item.currency)
          }
          accessibilityHint={strings.recurring.editHint}
          onPress={() => setEditing(item)}
        />
      ))}

      <View style={styles.add}>
        <Button
          label={strings.recurring.add}
          variant="secondary"
          onPress={() => setEditing('new')}
        />
      </View>

      {editing && (
        <RecurringForm
          recurring={changing ?? undefined}
          categories={categories}
          onSave={(saved) => (changing ? update(changing.id, saved) : add(saved))}
          onDelete={changing ? () => remove(changing.id) : undefined}
          onAddCategory={onAddCategory}
          onClose={() => setEditing(null)}
        />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  add: {
    marginTop: Spacing.medium,
  },
});
