import { StyleSheet, View } from 'react-native';

import { Option } from '@/components/option';
import { Spacing } from '@/constants/theme';

type OptionGroupProps<Value> = {
  options: { label: string; value: Value }[];
  selected: Value;
  onSelect: (value: Value) => void;
};

/** A few choices next to each other, of which one is always selected. */
export function OptionGroup<Value extends string | number | boolean>({
  options,
  selected,
  onSelect,
}: OptionGroupProps<Value>) {
  return (
    <View accessibilityRole="radiogroup" style={styles.options}>
      {options.map(({ label, value }) => (
        <Option
          key={label}
          label={label}
          isSelected={value === selected}
          onPress={() => onSelect(value)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.small,
  },
});
