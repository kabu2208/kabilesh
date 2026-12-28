import { Platform, StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts, ThemeColor, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?:
    | 'default'
    | 'defaultBold'
    | 'title'
    | 'small'
    | 'smallBold'
    | 'subtitle'
    | 'button'
    | 'link'
    | 'linkPrimary'
    | 'code';
  themeColor?: ThemeColor;
};

export function ThemedText({
  style,
  type = 'default',
  themeColor,
  ...rest
}: ThemedTextProps) {
  const theme = useTheme();
  const defaultColor = type === 'linkPrimary' ? theme.accent : theme[themeColor ?? 'text'];

  return (
    <Text
      style={[
        { color: themeColor ? theme[themeColor] : defaultColor },
        styles[type],
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  small: Typography.small,
  smallBold: Typography.smallBold,
  default: Typography.default,
  defaultBold: Typography.defaultBold,
  button: Typography.button,
  title: Typography.title,
  subtitle: Typography.subtitle,
  link: Typography.link,
  linkPrimary: Typography.linkPrimary,
  code: {
    ...Typography.code,
    fontFamily: Fonts.mono,
    fontWeight: Platform.select({ android: '700' }) ?? '500',
  },
});
