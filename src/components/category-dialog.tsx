import { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { CategoryPicker } from '@/components/category-picker';
import { Radius, Spacing, Typography } from '@/constants/theme';
import type { Category } from '@/db/categories';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';

type CategoryDialogProps = {
  title: string;
  /** The category to rename or delete. Leave out to add a new one. */
  category?: Category;
  otherCategories: Category[];
  onSave: (name: string) => void;
  /** `moveToId` is the category that takes over the expenses, if there are any. */
  onDelete?: (moveToId?: number) => void;
  onClose: () => void;
};

/** Asks for a category name. Used for adding and renaming, and for deleting with a confirmation. */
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
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [moveToId, setMoveToId] = useState<number | null>(null);

  /** Changes at once, unlike state, so a very quick second tap does nothing. */
  const isDone = useRef(false);

  const name = text.trim();
  const isTaken = otherCategories.some(
    (other) => other.name.toLowerCase() === name.toLowerCase()
  );
  const canSave = name !== '' && !isTaken;
  const mustMove = category !== undefined && category.expenseCount > 0;

  function finish(action: () => void) {
    if (!isDone.current) {
      isDone.current = true;
      action();
      onClose();
    }
  }

  function submit() {
    if (canSave) {
      finish(() => onSave(name));
    }
  }

  return (
    <Modal
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {category && isConfirmingDelete ? (
            <>
              <Text style={[Typography.heading, styles.title, { color: theme.text }]}>
                {strings.categories.deleteTitle(category.name)}
              </Text>
              <Text style={[Typography.body, { color: theme.textSecondary }]}>
                {mustMove
                  ? strings.categories.moveExpenses(category.expenseCount)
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
              <View style={styles.buttons}>
                <DialogButton
                  label={strings.categories.cancel}
                  color={theme.textSecondary}
                  onPress={() => setIsConfirmingDelete(false)}
                />
                <DialogButton
                  label={strings.categories.delete}
                  color={theme.danger}
                  disabled={mustMove && moveToId === null}
                  onPress={() => finish(() => onDelete?.(moveToId ?? undefined))}
                />
              </View>
            </>
          ) : (
            <>
              <Text style={[Typography.heading, styles.title, { color: theme.text }]}>{title}</Text>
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
              <View style={styles.buttons}>
                {category && otherCategories.length > 0 && (
                  <View style={styles.left}>
                    <DialogButton
                      label={strings.categories.delete}
                      color={theme.danger}
                      onPress={() => setIsConfirmingDelete(true)}
                    />
                  </View>
                )}
                <DialogButton
                  label={strings.categories.cancel}
                  color={theme.textSecondary}
                  onPress={onClose}
                />
                <DialogButton
                  label={strings.categories.save}
                  color={theme.primary}
                  disabled={!canSave}
                  onPress={submit}
                />
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

type DialogButtonProps = {
  label: string;
  color: string;
  disabled?: boolean;
  onPress: () => void;
};

function DialogButton({ label, color, disabled = false, onPress }: DialogButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, disabled && styles.disabled]}>
      <Text style={[Typography.label, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    // Near the top, so the keyboard never covers the dialog.
    paddingTop: '30%',
    paddingHorizontal: Spacing.large,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    padding: Spacing.large,
    paddingBottom: Spacing.small,
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  title: {
    marginBottom: Spacing.medium,
  },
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
  options: {
    maxHeight: 280,
    marginTop: Spacing.medium,
  },
  buttons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: Spacing.small,
  },
  left: {
    marginRight: 'auto',
    marginLeft: -Spacing.medium,
  },
  button: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: Spacing.medium,
  },
  disabled: {
    opacity: 0.4,
  },
});
