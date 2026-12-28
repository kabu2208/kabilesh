import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo } from 'react';

import AppTabs from '@/components/app-tabs';
import { LockGate } from '@/components/lock-gate';
import { Colors } from '@/constants/theme';
import { AppLockProvider } from '@/hooks/app-lock';
import { I18nProvider } from '@/hooks/i18n';
import { SafetyStateProvider } from '@/hooks/safety-state';
import { ThemePreferenceProvider, useThemePreference } from '@/hooks/theme-preference';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { scheme } = useThemePreference();
  const palette = Colors[scheme];

  const navigationTheme = useMemo(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: palette.accent,
        background: palette.background,
        card: palette.surface,
        text: palette.text,
        border: palette.border,
        notification: palette.accent,
      },
    };
  }, [scheme, palette]);

  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <AppTabs />
      <LockGate />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <ThemePreferenceProvider>
      <I18nProvider>
        <SafetyStateProvider>
          <AppLockProvider>
            <RootNavigator />
          </AppLockProvider>
        </SafetyStateProvider>
      </I18nProvider>
    </ThemePreferenceProvider>
  );
}
