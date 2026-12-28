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
  type ThemeColor,
} from '@/constants/theme';
import { useThemePreference } from '@/hooks/theme-preference';
import { useTheme } from '@/hooks/use-theme';

const SWATCHES: { key: ThemeColor; label: string }[] = [
  { key: 'background', label: 'Background (Deep Slate)' },
  { key: 'surface', label: 'Surface Card' },
  { key: 'backgroundElement', label: 'Element Fill' },
  { key: 'border', label: 'Border' },
  { key: 'text', label: 'Primary Text' },
  { key: 'textSecondary', label: 'Secondary Text' },
  { key: 'accent', label: 'Signal Orange Accent' },
  { key: 'accentSoft', label: 'Signal Orange Soft' },
];

export default function ThemeScreen() {
  const theme = useTheme();
  const { scheme, setPreference } = useThemePreference();

  return (
    <ThemedView style={styles.root}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          <View style={styles.content}>
            <View style={styles.header}>
              <ThemedText type="title">Theme System</ThemedText>
              <ThemedText type="default" themeColor="textSecondary">
                Active palette: {scheme === 'dark' ? 'Dark' : 'Light'} mode.
                Colors, typography, and touch targets are defined in{' '}
                <ThemedText type="code">src/constants/theme.ts</ThemedText>.
              </ThemedText>

              <ActionButton
                label={`Switch to ${scheme === 'dark' ? 'Light' : 'Dark'} Mode`}
                variant="primary"
                onPress={() =>
                  setPreference(scheme === 'dark' ? 'light' : 'dark')
                }
              />
            </View>

            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <ThemedText type="subtitle">Color Tokens</ThemedText>

              <View style={styles.swatchList}>
                {SWATCHES.map((swatch) => (
                  <View
                    key={swatch.key}
                    style={[
                      styles.swatchRow,
                      {
                        backgroundColor: theme.backgroundElement,
                        borderColor: theme.border,
                      },
                    ]}>
                    <View
                      style={[
                        styles.swatchChip,
                        {
                          backgroundColor: theme[swatch.key],
                          borderColor: theme.border,
                        },
                      ]}
                    />
                    <View style={styles.swatchMeta}>
                      <ThemedText type="defaultBold">{swatch.label}</ThemedText>
                      <ThemedText type="code" themeColor="textSecondary">
                        {swatch.key} · {theme[swatch.key]}
                      </ThemedText>
                    </View>
                  </View>
                ))}
              </View>
            </View>

            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <ThemedText type="subtitle">Large Text Scale</ThemedText>

              <View style={styles.typeStack}>
                <View style={styles.typeRow}>
                  <ThemedText type="title">Title</ThemedText>
                  <ThemedText type="code" themeColor="textSecondary">
                    36px / 42px · 800
                  </ThemedText>
                </View>

                <View style={styles.typeRow}>
                  <ThemedText type="subtitle">Subtitle</ThemedText>
                  <ThemedText type="code" themeColor="textSecondary">
                    26px / 34px · 700
                  </ThemedText>
                </View>

                <View style={styles.typeRow}>
                  <ThemedText type="default">
                    Default body text stays large and high contrast.
                  </ThemedText>
                  <ThemedText type="code" themeColor="textSecondary">
                    18px / 26px · 500
                  </ThemedText>
                </View>

                <View style={styles.typeRow}>
                  <ThemedText type="small" themeColor="textSecondary">
                    Small helper text never drops below 16px.
                  </ThemedText>
                  <ThemedText type="code" themeColor="textSecondary">
                    16px / 22px · 500
                  </ThemedText>
                </View>
              </View>
            </View>

            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <ThemedText type="subtitle">56px Touch Targets</ThemedText>
              <ThemedText type="default" themeColor="textSecondary">
                All interactive controls use{' '}
                <ThemedText type="code">
                  TouchTarget.minHeight = {TouchTarget.minHeight}
                </ThemedText>{' '}
                for confident thumb taps.
              </ThemedText>

              <View style={styles.actionsStack}>
                <ActionButton label="Primary (56px min)" variant="primary" />
                <ActionButton label="Secondary (56px min)" variant="secondary" />
                <ActionButton label="Outline (56px min)" variant="outline" />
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
  header: {
    gap: Spacing.three,
  },
  card: {
    padding: Spacing.four,
    borderRadius: Radii.lg,
    borderWidth: 2,
    gap: Spacing.three,
  },
  swatchList: {
    gap: Spacing.two,
  },
  swatchRow: {
    minHeight: TouchTarget.minHeight,
    padding: Spacing.two,
    borderRadius: Radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  swatchChip: {
    width: 44,
    height: 44,
    borderRadius: Radii.sm,
    borderWidth: 1,
  },
  swatchMeta: {
    flex: 1,
    gap: 2,
  },
  typeStack: {
    gap: Spacing.three,
  },
  typeRow: {
    gap: Spacing.one,
  },
  actionsStack: {
    gap: Spacing.three,
  },
});
