import { Image } from 'react-native';

/** The three little accountants, each on the screen that matches its work. */
const mascots = {
  /** Holds a calculator and a receipt: expenses. */
  fox: require('@/assets/images/fox.webp'),
  /** Scans with a phone: receipts. */
  kiwi: require('@/assets/images/kiwi.webp'),
  /** Carries the folders: reports. */
  hedgehog: require('@/assets/images/hedgehog.webp'),
};

type MascotProps = {
  name: keyof typeof mascots;
  height: number;
};

/** A decoration, so screen readers skip it. */
export function Mascot({ name, height }: MascotProps) {
  return (
    <Image
      source={mascots[name]}
      resizeMode="contain"
      accessible={false}
      importantForAccessibility="no"
      style={{ height, width: height * 0.76 }}
    />
  );
}
