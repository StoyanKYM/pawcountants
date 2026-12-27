import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type OptionProps = {
  label: string;
  isSelected: boolean;
  /** Shows a dot in this color before the label. */
  dotColor?: string;
  onPress: () => void;
};

/** One of several choices, of which exactly one can be selected. */
export function Option({ label, isSelected, dotColor, onPress }: OptionProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: isSelected }}
      onPress={onPress}
      style={[
        styles.option,
        { borderColor: theme.fieldBorder, backgroundColor: theme.card },
        isSelected && { borderColor: theme.primary, backgroundColor: theme.primary },
      ]}>
      {dotColor && (
        <View style={[styles.dot, { backgroundColor: dotColor, borderColor: theme.card }]} />
      )}
      <Text
        style={[
          Typography.label,
          styles.label,
          { color: isSelected ? theme.onPrimary : theme.text },
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    maxWidth: '100%',
    paddingHorizontal: Spacing.medium,
    gap: Spacing.small,
    borderWidth: 1,
    borderRadius: Radius.pill,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
  },
  label: {
    flexShrink: 1,
  },
});
