import { useState } from 'react';

import { CategoryDialog } from '@/components/category-dialog';
import { CategoryPicker } from '@/components/category-picker';
import { Field } from '@/components/field';
import type { Category, NewCategory } from '@/db/categories';
import { strings } from '@/i18n';

type CategoryFieldProps = {
  categories: Category[];
  selectedId: number | null;
  /** A category that cannot be chosen here. Its name is still taken for a new one. */
  hiddenId?: number;
  error?: string;
  onSelect: (id: number) => void;
  /** Gives the id of the new category, or undefined if it could not be saved. */
  onAdd: (category: NewCategory) => Promise<number | undefined>;
};

/** Chooses a category in a form, or adds a new one without leaving it. */
export function CategoryField({
  categories,
  selectedId,
  hiddenId,
  error,
  onSelect,
  onAdd,
}: CategoryFieldProps) {
  const [isAdding, setIsAdding] = useState(false);

  /** The new category is selected at once, because that is why the user adds it here. */
  async function add(category: NewCategory) {
    const id = await onAdd(category);
    if (id !== undefined) {
      onSelect(id);
    }
  }

  return (
    <Field label={strings.expenses.category} error={error}>
      <CategoryPicker
        categories={categories.filter(({ id }) => id !== hiddenId)}
        selectedId={selectedId}
        onSelect={onSelect}
        onAdd={() => setIsAdding(true)}
      />
      {isAdding && (
        <CategoryDialog
          title={strings.categories.addTitle}
          otherCategories={categories}
          onSave={add}
          onClose={() => setIsAdding(false)}
        />
      )}
    </Field>
  );
}
