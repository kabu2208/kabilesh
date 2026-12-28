/**
 * Deep Slate & Signal Orange design system.
 * Supports high-contrast light and dark modes, large readable typography,
 * and a 56px minimum touch target for accessible interaction.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#0F172A',
    textSecondary: '#475569',
    background: '#F4F6F9',
    backgroundElement: '#E9EDF2',
    backgroundSelected: '#DDE3EC',
    surface: '#FFFFFF',
    border: '#C7D0DC',
    accent: '#EA580C',
    accentPressed: '#C2410C',
    accentText: '#FFFFFF',
    accentSoft: '#FFEDD5',
  },
  dark: {
    text: '#F8FAFC',
    textSecondary: '#CBD5E1',
    background: '#0B1220',
    backgroundElement: '#131C2E',
    backgroundSelected: '#1E2A42',
    surface: '#162033',
    border: '#2C3B57',
    accent: '#FF6B1A',
    accentPressed: '#E85A0C',
    accentText: '#0B1220',
    accentSoft: '#3A1F12',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radii = {
  sm: 10,
  md: 14,
  lg: 20,
  pill: 999,
} as const;

export const TouchTarget = {
  minHeight: 56,
  minWidth: 56,
} as const;

export const Typography = {
  small: { fontSize: 16, lineHeight: 22, fontWeight: '500' as const },
  smallBold: { fontSize: 16, lineHeight: 22, fontWeight: '700' as const },
  default: { fontSize: 18, lineHeight: 26, fontWeight: '500' as const },
  defaultBold: { fontSize: 18, lineHeight: 26, fontWeight: '700' as const },
  button: { fontSize: 18, lineHeight: 22, fontWeight: '700' as const },
  subtitle: { fontSize: 26, lineHeight: 34, fontWeight: '700' as const },
  title: { fontSize: 36, lineHeight: 42, fontWeight: '800' as const },
  link: { fontSize: 18, lineHeight: 26, fontWeight: '600' as const },
  linkPrimary: { fontSize: 18, lineHeight: 26, fontWeight: '700' as const },
  code: { fontSize: 15, lineHeight: 22 },
} as const;

export const BottomTabInset = Platform.select({ ios: 56, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
