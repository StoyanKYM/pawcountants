import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useWindowDimensions, type ColorValue } from 'react-native';

export type IconName = SymbolViewProps['name'];

type IconProps = {
  name: IconName;
  color: ColorValue;
  size?: number;
};

/**
 * An icon that keeps its size. It is a letter of a font, so with large text on the phone it would
 * grow out of its button.
 */
export function Icon({ name, color, size = 24 }: IconProps) {
  const { fontScale } = useWindowDimensions();

  return (
    <SymbolView
      name={name}
      tintColor={color}
      size={size / fontScale}
      style={{ width: size, height: size }}
    />
  );
}
