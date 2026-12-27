import { useRef, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { CategoryDialog } from '@/components/category-dialog';
import { CategoryPicker } from '@/components/category-picker';
import { DateField } from '@/components/date-field';
import { Radius, Spacing, Typography } from '@/constants/theme';
import type { Category } from '@/db/categories';
import type { NewExpense } from '@/db/expenses';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';
import { toDateText } from '@/lib/dates';
import { DEFAULT_CURRENCY, parseAmount } from '@/lib/money';

type ExpenseFormProps = {
  categories: Category[];
  onSave: (expense: NewExpense) => Promise<void>;
  /** Gives the id of the new category, or undefined if it could not be saved. */
  onAddCategory: (name: string) => Promise<number | undefined>;
  onClose: () => void;
};

/** A full-screen form for one expense. */
export function ExpenseForm({ categories, onSave, onAddCategory, onClose }: ExpenseFormProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [amountText, setAmountText] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(() => toDateText(new Date()));
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  /** Errors stay hidden until the first try to save. */
  const [showErrors, setShowErrors] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  /** Changes at once, unlike state, so a very quick second tap cannot save again. */
  const saveStarted = useRef(false);

  const amount = parseAmount(amountText);

  /** The new category is selected at once, because that is why the user adds it here. */
  async function addCategory(name: string) {
    const id = await onAddCategory(name);
    if (id !== undefined) {
      setCategoryId(id);
    }
  }

  async function submit() {
    if (saveStarted.current) {
      return;
    }
    if (amount === null || categoryId === null) {
      setShowErrors(true);
      return;
    }

    saveStarted.current = true;
    setIsSaving(true);
    try {
      await onSave({
        amount,
        currency: DEFAULT_CURRENCY,
        date,
        categoryId,
        description: description.trim(),
      });
      onClose();
    } catch {
      saveStarted.current = false;
      setIsSaving(false); // Keep the form open, so nothing typed is lost.
      Alert.alert(strings.expenses.saveFailed);
    }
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
          <Button label={strings.expenses.save} disabled={isSaving} onPress={submit} />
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
            {strings.expenses.addTitle}
          </Text>

          <Text style={labelStyle}>{strings.expenses.amount}</Text>
          <TextInput
            autoFocus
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
  categoryError: {
    marginTop: 0,
    marginBottom: Spacing.small,
  },
});
