import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CategoryColors, Spacing, Typography } from '@/constants/theme';
import { useLargeText } from '@/hooks/use-large-text';
import { useTheme } from '@/hooks/use-theme';

type ListRowProps = {
  /** Index in CategoryColors. */
  color: number;
  title: string;
  /** Smaller text under the title. */
  details?: string;
  /** Stands at the end, for example an amount. */
  value: string;
  /** Shows the value in the color of buttons, when it says what a tap does. */
  isAction?: boolean;
  /** Leaves out the line below, when nothing follows. */
  isLast?: boolean;
  accessibilityHint?: string;
  /** Leave out for a row that only shows something. */
  onPress?: () => void;
};

/** One line in a list, with the color of its category. A tap opens it. */
export function ListRow({
  color,
  title,
  details,
  value,
  isAction = false,
  isLast = false,
  accessibilityHint,
  onPress,
}: ListRowProps) {
  const theme = useTheme();
  const isLargeText = useLargeText();
  const accessibilityLabel = [title, value, details].filter(Boolean).join(', ');
  const rowStyle = [styles.row, !isLast && [styles.line, { borderBottomColor: theme.border }]];

  const end = (
    <Text
      style={[Typography.label, styles.value, { color: isAction ? theme.primary : theme.text }]}>
      {value}
    </Text>
  );
  const content = (
    <>
      <View style={[styles.dot, { backgroundColor: CategoryColors[color] }]} />
      <View style={styles.text}>
        <Text style={[Typography.label, { color: theme.text }]}>{title}</Text>
        {details && (
          <Text style={[Typography.small, { color: theme.textSecondary }]}>{details}</Text>
        )}
        {isLargeText && end}
      </View>
      {!isLargeText && end}
    </>
  );

  if (!onPress) {
    return (
      <View accessible accessibilityLabel={accessibilityLabel} style={rowStyle}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [rowStyle, pressed && styles.pressed]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    paddingVertical: Spacing.small,
    gap: Spacing.medium,
  },
  line: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  text: {
    flex: 1,
  },
  value: {
    fontVariant: ['tabular-nums'],
  },
  pressed: {
    opacity: 0.6,
  },
});
