import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

/** Near the top and in the side margins, so that no star is ever behind text. */
const stars = [
  { left: '2%', top: '34%', size: 10 },
  { left: '14%', top: '6%', size: 12 },
  { left: '46%', top: '5%', size: 16 },
  { left: '92%', top: '9%', size: 14 },
  { left: '96%', top: '44%', size: 10 },
] as const;

type SkyProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** The mint sky with stars from the logo, the home of the mascots. */
export function Sky({ children, style }: SkyProps) {
  const theme = useTheme();

  return (
    <LinearGradient colors={theme.sky} style={style}>
      {stars.map(({ left, top, size }) => (
        <View key={left} style={[styles.star, { left, top, width: size, height: size }]}>
          <View style={[styles.ray, { backgroundColor: theme.star, width: size, height: 3 }]} />
          <View style={[styles.ray, { backgroundColor: theme.star, width: 3, height: size }]} />
        </View>
      ))}
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  star: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ray: {
    position: 'absolute',
    borderRadius: 2,
  },
});
