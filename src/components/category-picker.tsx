import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Option } from '@/components/option';
import { CategoryColors, Radius, Spacing, Typography } from '@/constants/theme';
import type { Category } from '@/db/categories';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';

type CategoryPickerProps = {
  categories: Category[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  /** Shows a "+ New category" button at the end. */
  onAdd?: () => void;
};

/** Shows the categories as buttons, of which one can be selected. */
export function CategoryPicker({ categories, selectedId, onSelect, onAdd }: CategoryPickerProps) {
  const theme = useTheme();

  return (
    <View accessibilityRole="radiogroup" style={styles.list}>
      {categories.map((category) => (
        <Option
          key={category.id}
          label={category.name}
          dotColor={CategoryColors[category.color]}
          isSelected={category.id === selectedId}
          onPress={() => onSelect(category.id)}
        />
      ))}
      {onAdd && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.categories.addTitle}
          onPress={onAdd}
          style={({ pressed }) => [
            styles.add,
            { borderColor: theme.primary },
            pressed && styles.pressed,
          ]}>
          <SymbolView
            name={{ ios: 'plus', android: 'add', web: 'add' }}
            tintColor={theme.primary}
            size={20}
          />
          <Text style={[Typography.label, { color: theme.primary }]}>
            {strings.categories.addTitle}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.small,
  },
  // A dashed edge sets it apart from the real categories.
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingLeft: Spacing.medium - 4,
    paddingRight: Spacing.medium,
    gap: 4,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: Radius.pill,
  },
  pressed: {
    opacity: 0.6,
  },
});
