import { Pressable, StyleSheet, Text, View } from 'react-native';

import { IconButton } from '@/components/icon-button';
import { CategoryColors, Spacing, Typography } from '@/constants/theme';
import type { Category } from '@/db/categories';
import { useLargeText } from '@/hooks/use-large-text';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';

type CategoryRowProps = {
  category: Category;
  isFirst: boolean;
  isLast: boolean;
  onEdit: () => void;
  onMove: (step: -1 | 1) => void;
};

/** One category: tap the name to change it, tap an arrow to move it. */
export function CategoryRow({ category, isFirst, isLast, onEdit, onMove }: CategoryRowProps) {
  const theme = useTheme();
  const isLargeText = useLargeText();

  return (
    <View style={[styles.row, isLargeText && styles.wrapped, { borderBottomColor: theme.border }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={strings.categories.edit(category.name)}
        accessibilityHint={category.isSaving ? strings.categories.savings : undefined}
        onPress={onEdit}
        style={({ pressed }) => [
          styles.name,
          isLargeText && styles.wholeLine,
          pressed && styles.pressed,
        ]}>
        <View style={[styles.dot, { backgroundColor: CategoryColors[category.color] }]} />
        <View style={styles.text}>
          <Text style={[Typography.label, { color: theme.text }]}>{category.name}</Text>
          {category.isSaving && (
            <Text style={[Typography.small, { color: theme.textSecondary }]}>
              {strings.categories.savings}
            </Text>
          )}
        </View>
      </Pressable>
      <IconButton
        icon={{ android: 'keyboard_arrow_up', web: 'keyboard_arrow_up' }}
        label={strings.categories.moveUp(category.name)}
        disabled={isFirst}
        onPress={() => onMove(-1)}
      />
      <IconButton
        icon={{ android: 'keyboard_arrow_down', web: 'keyboard_arrow_down' }}
        label={strings.categories.moveDown(category.name)}
        disabled={isLast}
        onPress={() => onMove(1)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  // The arrows go below the name.
  wrapped: {
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
  },
  wholeLine: {
    flexBasis: '100%',
  },
  name: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingVertical: Spacing.small,
    gap: Spacing.medium,
  },
  text: {
    flex: 1,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  pressed: {
    opacity: 0.6,
  },
});
