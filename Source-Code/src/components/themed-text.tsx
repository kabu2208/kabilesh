import { Platform, StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts, ThemeColor, Typography } from '@/constants/theme';
import { useI18n } from '@/hooks/i18n';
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
  const { largeFont } = useI18n();
  const defaultColor =
    type === 'linkPrimary' ? theme.accent : theme[themeColor ?? 'text'];

  const base = styles[type];
  const scale = largeFont ? 1.18 : 1;
  const scaled = largeFont
    ? {
        fontSize: Math.round((base.fontSize ?? 18) * scale),
        lineHeight: Math.round((base.lineHeight ?? 24) * scale),
      }
    : undefined;

  return (
    <Text
      style={[
        { color: themeColor ? theme[themeColor] : defaultColor },
        base,
        scaled,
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
