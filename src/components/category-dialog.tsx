import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { CategoryPicker } from '@/components/category-picker';
import { Dialog, DialogButton, DialogButtons } from '@/components/dialog';
import { Radius, Spacing, Typography } from '@/constants/theme';
import type { Category, NewCategory } from '@/db/categories';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';

type CategoryDialogProps = {
  title: string;
  /** The category to change or delete. Leave out to add a new one. */
  category?: Category;
  otherCategories: Category[];
  onSave: (category: NewCategory) => void;
  /** `moveToId` is the category that takes over the expenses, if there are any. */
  onDelete?: (moveToId?: number) => void;
  onClose: () => void;
};

/** Adds or changes a category, or deletes it after a confirmation. */
export function CategoryDialog({
  title,
  category,
  otherCategories,
  onSave,
  onDelete,
  onClose,
}: CategoryDialogProps) {
  const theme = useTheme();
  const [text, setText] = useState(category?.name ?? '');
  const [isSaving, setIsSaving] = useState(category?.isSaving ?? false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [moveToId, setMoveToId] = useState<number | null>(null);

  /** Changes at once, unlike state, so a very quick second tap does nothing. */
  const isDone = useRef(false);

  const name = text.trim();
  const isTaken = otherCategories.some(
    (other) => other.name.toLowerCase() === name.toLowerCase()
  );
  const canSave = name !== '' && !isTaken;
  const mustMove = category !== undefined && category.expenseCount + category.recurringCount > 0;

  function finish(action: () => void) {
    if (!isDone.current) {
      isDone.current = true;
      action();
      onClose();
    }
  }

  function submit() {
    if (canSave) {
      finish(() => onSave({ name, isSaving }));
    }
  }

  if (category && isConfirmingDelete) {
    return (
      <Dialog title={strings.categories.deleteTitle(category.name)} onClose={onClose}>
        <Text style={[Typography.body, { color: theme.textSecondary }]}>
          {mustMove
            ? strings.categories.moveExpenses(category.expenseCount, category.recurringCount)
            : strings.categories.deleteWarning}
        </Text>
        {mustMove && (
          <ScrollView style={styles.options}>
            <CategoryPicker
              categories={otherCategories}
              selectedId={moveToId}
              onSelect={setMoveToId}
            />
          </ScrollView>
        )}
        <DialogButtons>
          <DialogButton
            label={strings.cancel}
            color={theme.textSecondary}
            onPress={() => setIsConfirmingDelete(false)}
          />
          <DialogButton
            label={strings.delete}
            color={theme.danger}
            disabled={mustMove && moveToId === null}
            onPress={() => finish(() => onDelete?.(moveToId ?? undefined))}
          />
        </DialogButtons>
      </Dialog>
    );
  }

  return (
    <Dialog title={title} onClose={onClose}>
      <TextInput
        autoFocus
        accessibilityLabel={strings.categories.nameLabel}
        placeholder={strings.categories.nameLabel}
        placeholderTextColor={theme.textSecondary}
        value={text}
        onChangeText={setText}
        onSubmitEditing={submit}
        submitBehavior="submit"
        returnKeyType="done"
        maxLength={40}
        style={[
          Typography.body,
          styles.input,
          { color: theme.text, borderColor: theme.fieldBorder },
        ]}
      />
      {isTaken && (
        <Text
          accessibilityLiveRegion="polite"
          style={[Typography.small, styles.error, { color: theme.danger }]}>
          {strings.categories.nameTaken}
        </Text>
      )}
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel={strings.categories.savings}
        accessibilityHint={strings.categories.savingsHint}
        accessibilityState={{ checked: isSaving }}
        onPress={() => setIsSaving(!isSaving)}
        style={styles.savings}>
        <View style={styles.savingsText}>
          <Text style={[Typography.label, { color: theme.text }]}>
            {strings.categories.savings}
          </Text>
          <Text style={[Typography.small, { color: theme.textSecondary }]}>
            {strings.categories.savingsHint}
          </Text>
        </View>
        {/* The whole row takes the tap, the switch only shows the state. */}
        <View importantForAccessibility="no-hide-descendants" style={styles.switch}>
          <Switch
            value={isSaving}
            trackColor={{ false: theme.fieldBorder, true: theme.primary }}
            thumbColor={theme.card}
          />
        </View>
      </Pressable>
      <DialogButtons>
        {category && otherCategories.length > 0 && (
          <View style={styles.left}>
            <DialogButton
              label={strings.delete}
              color={theme.danger}
              onPress={() => setIsConfirmingDelete(true)}
            />
          </View>
        )}
        <DialogButton
          label={strings.cancel}
          color={theme.textSecondary}
          onPress={onClose}
        />
        <DialogButton
          label={strings.save}
          color={theme.primary}
          disabled={!canSave}
          onPress={submit}
        />
      </DialogButtons>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 48,
    paddingHorizontal: Spacing.medium,
    borderWidth: 1,
    borderRadius: Radius.field,
    // The line height would push the typed text off center on Android.
    lineHeight: undefined,
  },
  error: {
    marginTop: Spacing.small,
  },
  savings: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    marginTop: Spacing.medium,
    gap: Spacing.medium,
  },
  savingsText: {
    flex: 1,
  },
  switch: {
    pointerEvents: 'none',
  },
  options: {
    // Five and a half rows: the cut row shows that the list goes on.
    maxHeight: 304,
    marginTop: Spacing.medium,
  },
  left: {
    marginRight: 'auto',
    marginLeft: -Spacing.medium,
  },
});
