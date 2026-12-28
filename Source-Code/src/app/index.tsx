import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/action-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import {
  BottomTabInset,
  MaxContentWidth,
  Radii,
  Spacing,
  TouchTarget,
} from '@/constants/theme';
import {
  useThemePreference,
  type ThemePreference,
} from '@/hooks/theme-preference';
import { useTheme } from '@/hooks/use-theme';

const MODE_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export default function HomeScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { preference, scheme, setPreference } = useThemePreference();
  const [tapCount, setTapCount] = useState(0);

  return (
    <ThemedView style={styles.root}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          <View style={styles.content}>
            <View
              style={[
                styles.heroCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <View
                style={[styles.badge, { backgroundColor: theme.accentSoft }]}>
                <ThemedText type="smallBold" style={{ color: theme.accent }}>
                  {scheme.toUpperCase()} MODE ACTIVE
                </ThemedText>
              </View>

              <ThemedText type="title">Slate Signal</ThemedText>

              <ThemedText type="default" themeColor="textSecondary">
                High-contrast deep slate and signal orange starter built with
                Expo Router, large text, and 56px minimum touch targets.
              </ThemedText>

              <View style={styles.metricsRow}>
                <View
                  style={[
                    styles.metricBox,
                    { backgroundColor: theme.backgroundElement },
                  ]}>
                  <ThemedText type="subtitle" style={{ color: theme.accent }}>
                    56px
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    Min touch target
                  </ThemedText>
                </View>

                <View
                  style={[
                    styles.metricBox,
                    { backgroundColor: theme.backgroundElement },
                  ]}>
                  <ThemedText type="subtitle" style={{ color: theme.accent }}>
                    18px
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    Base body text
                  </ThemedText>
                </View>
              </View>
            </View>

            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <ThemedText type="subtitle">Appearance</ThemedText>
              <ThemedText type="default" themeColor="textSecondary">
                Follow the device setting or preview light and dark modes right
                away.
              </ThemedText>

              <View style={styles.modeRow}>
                {MODE_OPTIONS.map((option) => (
                  <ActionButton
                    key={option.value}
                    label={option.label}
                    variant="secondary"
                    selected={preference === option.value}
                    onPress={() => setPreference(option.value)}
                    style={styles.modeButton}
                  />
                ))}
              </View>
            </View>

            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <ThemedText type="subtitle">Quick Actions</ThemedText>
              <ThemedText type="default" themeColor="textSecondary">
                Every button below meets the {TouchTarget.minHeight}px minimum
                height. Taps recorded: {tapCount}.
              </ThemedText>

              <View style={styles.actionsStack}>
                <ActionButton
                  label="Primary Signal Action"
                  variant="primary"
                  onPress={() => setTapCount((count) => count + 1)}
                />
                <ActionButton
                  label="Inspect Theme & Type Scale"
                  variant="outline"
                  onPress={() => router.push('/explore')}
                />
                <ActionButton
                  label="Reset Tap Counter"
                  variant="secondary"
                  disabled={tapCount === 0}
                  onPress={() => setTapCount(0)}
                />
              </View>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.six,
    alignItems: 'center',
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.four,
  },
  heroCard: {
    padding: Spacing.four,
    borderRadius: Radii.lg,
    borderWidth: 2,
    gap: Spacing.three,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radii.pill,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: Spacing.three,
    marginTop: Spacing.one,
  },
  metricBox: {
    flex: 1,
    padding: Spacing.three,
    borderRadius: Radii.md,
    gap: Spacing.one,
  },
  card: {
    padding: Spacing.four,
    borderRadius: Radii.lg,
    borderWidth: 2,
    gap: Spacing.three,
  },
  modeRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  modeButton: {
    flex: 1,
    minWidth: 92,
  },
  actionsStack: {
    gap: Spacing.three,
  },
});
