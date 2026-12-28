import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Pressable, StyleSheet } from 'react-native';

import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type IconButtonProps = {
  icon: SymbolViewProps['name'];
  /** Read aloud by screen readers, because the button shows no text. */
  label: string;
  disabled?: boolean;
  /** With an edge, next to another button. */
  isOutlined?: boolean;
  onPress: () => void;
};

export function IconButton({
  icon,
  label,
  disabled = false,
  isOutlined = false,
  onPress,
}: IconButtonProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isOutlined && [
          styles.outlined,
          { borderColor: theme.fieldBorder, backgroundColor: theme.card },
        ],
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}>
      <SymbolView name={icon} tintColor={theme.textSecondary} size={24} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlined: {
    borderWidth: 1,
    borderRadius: Radius.pill,
  },
  pressed: {
    opacity: 0.6,
  },
  disabled: {
    opacity: 0.25,
  },
});
