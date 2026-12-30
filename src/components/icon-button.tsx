import { Pressable, StyleSheet } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type IconButtonProps = {
  icon: IconName;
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
      <Icon name={icon} color={theme.textSecondary} />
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
