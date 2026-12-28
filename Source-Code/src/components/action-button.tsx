import { Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { Radii, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from './themed-text';

export type ActionButtonVariant = 'primary' | 'secondary' | 'outline';

export type ActionButtonProps = Omit<PressableProps, 'style'> & {
  label: string;
  variant?: ActionButtonVariant;
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function ActionButton({
  label,
  variant = 'primary',
  selected = false,
  disabled = false,
  style,
  ...rest
}: ActionButtonProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rest.accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled, selected }}
      disabled={disabled}
      style={({ pressed }) => {
        const backgroundColor =
          variant === 'primary'
            ? pressed
              ? theme.accentPressed
              : theme.accent
            : variant === 'secondary'
              ? pressed
                ? theme.backgroundSelected
                : selected
                  ? theme.accentSoft
                  : theme.backgroundElement
              : pressed
                ? theme.backgroundSelected
                : 'transparent';

        const borderColor =
          variant === 'outline' || selected ? theme.accent : theme.border;

        return [
          styles.base,
          {
            backgroundColor,
            borderColor,
            borderWidth: variant === 'primary' ? 0 : 2,
            opacity: disabled ? 0.5 : 1,
          },
          style,
        ];
      }}
      {...rest}>
      <ThemedText
        type="button"
        style={{
          color:
            variant === 'primary'
              ? theme.accentText
              : selected
                ? theme.accent
                : theme.text,
        }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: TouchTarget.minHeight,
    minWidth: TouchTarget.minWidth,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
