import { useAppearance } from '@/components/appearance-provider';
import { Colors, type Theme } from '@/constants/theme';

/** Returns the light or dark colors, as chosen in Settings. */
export function useTheme(): Theme {
  return Colors[useAppearance().scheme];
}
