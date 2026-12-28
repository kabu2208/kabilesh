import { Colors } from '@/constants/theme';
import { useThemePreference } from '@/hooks/theme-preference';

export function useTheme() {
  const { scheme } = useThemePreference();
  return Colors[scheme];
}
