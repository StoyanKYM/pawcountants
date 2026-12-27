import { Pressable, StyleSheet, Text, View } from 'react-native';

import { IconButton } from '@/components/icon-button';
import { CategoryColors, Spacing, Typography } from '@/constants/theme';
import type { Category } from '@/db/categories';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';

type CategoryRowProps = {
  category: Category;
  isFirst: boolean;
  isLast: boolean;
  onRename: () => void;
  onMove: (step: -1 | 1) => void;
};

/** One category: tap the name to rename it, tap an arrow to move it. */
export function CategoryRow({ category, isFirst, isLast, onRename, onMove }: CategoryRowProps) {
  const theme = useTheme();

  return (
    <View style={[styles.row, { borderBottomColor: theme.border }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={strings.categories.rename(category.name)}
        onPress={onRename}
        style={({ pressed }) => [styles.name, pressed && styles.pressed]}>
        <View style={[styles.dot, { backgroundColor: CategoryColors[category.color] }]} />
        <Text style={[Typography.label, styles.nameText, { color: theme.text }]}>{category.name}</Text>
      </Pressable>
      <IconButton
        icon={{ ios: 'chevron.up', android: 'keyboard_arrow_up', web: 'keyboard_arrow_up' }}
        label={strings.categories.moveUp(category.name)}
        disabled={isFirst}
        onPress={() => onMove(-1)}
      />
      <IconButton
        icon={{ ios: 'chevron.down', android: 'keyboard_arrow_down', web: 'keyboard_arrow_down' }}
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
  name: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingVertical: Spacing.small,
    gap: Spacing.medium,
  },
  nameText: {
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
