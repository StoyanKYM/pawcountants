import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { TextField } from '@/components/field';
import { ListRow } from '@/components/list-row';
import { Radius, Spacing } from '@/constants/theme';
import { getKnownExpenses, type KnownExpense } from '@/db/expenses';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';
import { formatAmount } from '@/lib/money';
import { suggest } from '@/lib/suggest';

type DescriptionFieldProps = {
  value: string;
  error?: string;
  autoFocus?: boolean;
  onChange: (text: string) => void;
  /** Runs when the user takes a suggestion. */
  onPick: (known: KnownExpense) => void;
};

/** The description of an expense. While the user types, it suggests what was used before. */
export function DescriptionField({
  value,
  error,
  autoFocus,
  onChange,
  onPick,
}: DescriptionFieldProps) {
  const theme = useTheme();
  const db = useSQLiteContext();
  const [known, setKnown] = useState<KnownExpense[]>([]);
  /** Not when the form opens with a description, and not after the user took a suggestion. */
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    getKnownExpenses(db).then(setKnown, () => {}); // The form works without suggestions too.
  }, [db]);

  const suggestions = isTyping ? suggest(known, value) : [];

  return (
    <View>
      <TextField
        label={strings.expenses.description}
        error={error}
        autoFocus={autoFocus}
        placeholder={strings.expenses.descriptionHint}
        value={value}
        onChangeText={(text) => {
          setIsTyping(true);
          onChange(text);
        }}
        maxLength={80}
      />
      {suggestions.length > 0 && (
        <View
          style={[styles.list, { backgroundColor: theme.card, borderColor: theme.fieldBorder }]}>
          {suggestions.map((suggestion, index) => (
            <ListRow
              key={suggestion.description}
              color={suggestion.categoryColor}
              title={suggestion.description}
              details={suggestion.categoryName}
              value={formatAmount(suggestion.amount, suggestion.currency)}
              isLast={index === suggestions.length - 1}
              accessibilityHint={strings.expenses.suggestionHint}
              onPress={() => {
                setIsTyping(false);
                onPick(suggestion);
              }}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    marginTop: Spacing.small,
    paddingHorizontal: Spacing.medium,
    borderWidth: 1,
    borderRadius: Radius.field,
  },
});
