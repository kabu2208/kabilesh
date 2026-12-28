import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/action-button';
import { DisasterGuidesSection } from '@/components/disaster-guides-section';
import { GoBagChecklist } from '@/components/go-bag-checklist';
import { SafetyCheckModal } from '@/components/safety-check-modal';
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
  useAppLock,
} from '@/hooks/app-lock';
import { useSafetyState } from '@/hooks/safety-state';
import {
  useThemePreference,
  type ThemePreference,
} from '@/hooks/theme-preference';
import { useTheme } from '@/hooks/use-theme';

type HomeMode = 'calm' | 'crisis';

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export default function HomeScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { preference, scheme, setPreference } = useThemePreference();
  const { isEnabled: lockEnabled, isLocked, emergencyBypass } = useAppLock();
  const { hasHazard, isCaptureBlocked } = useSafetyState();
  const [homeMode, setHomeMode] = useState<HomeMode>('calm');
  const [safetyVisible, setSafetyVisible] = useState(false);
  const [tapCount, setTapCount] = useState(0);

  const safetyOnly = lockEnabled && isLocked && emergencyBypass;
  const isCrisis = safetyOnly || homeMode === 'crisis';

  const handleCallHelp = () => {
    Alert.alert('Call Help', 'Emergency calling flow coming next.');
  };

  return (
    <ThemedView style={styles.root}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            isCrisis && styles.crisisScrollContent,
          ]}
          showsVerticalScrollIndicator={false}>
          <View style={styles.content}>
            {!safetyOnly && (
              <View
                style={[
                  styles.toggleBar,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}>
                <ActionButton
                  label="Calm"
                  variant={!isCrisis ? 'secondary' : 'outline'}
                  selected={!isCrisis}
                  onPress={() => setHomeMode('calm')}
                  style={styles.toggleButton}
                />
                <ActionButton
                  label="Crisis"
                  variant={isCrisis ? 'primary' : 'outline'}
                  selected={isCrisis}
                  onPress={() => setHomeMode('crisis')}
                  style={styles.toggleButton}
                />
              </View>
            )}

            {isCrisis ? (
              <View style={styles.crisisActions}>
                {hasHazard && (
                  <View
                    style={[
                      styles.hazardBanner,
                      {
                        backgroundColor: theme.accentSoft,
                        borderColor: theme.accent,
                      },
                    ]}>
                    <ThemedText type="title" style={{ color: theme.accent }}>
                      DO NOT ENTER
                    </ThemedText>
                    <ThemedText type="defaultBold">
                      Hazard reported in safety check. Capture Damage is
                      blocked.
                    </ThemedText>
                  </View>
                )}

                <ActionButton
                  label="Am I Safe"
                  variant="secondary"
                  onPress={() => setSafetyVisible(true)}
                  style={styles.crisisButton}
                />
                <ActionButton
                  label={
                    isCaptureBlocked
                      ? 'Capture Damage (Blocked)'
                      : 'Capture Damage'
                  }
                  variant="secondary"
                  disabled={isCaptureBlocked}
                  onPress={() =>
                    Alert.alert(
                      'Capture Damage',
                      'Damage capture flow coming next.'
                    )
                  }
                  style={styles.crisisButton}
                />
                <ActionButton
                  label="Call Help"
                  variant="primary"
                  onPress={handleCallHelp}
                  style={styles.crisisButton}
                />
              </View>
            ) : (
              <>
                <View
                  style={[
                    styles.heroCard,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                    },
                  ]}>
                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: theme.accentSoft },
                    ]}>
                    <ThemedText type="smallBold" style={{ color: theme.accent }}>
                      {scheme.toUpperCase()} MODE ACTIVE
                    </ThemedText>
                  </View>

                  <ThemedText type="title">Slate Signal</ThemedText>

                  <ThemedText type="default" themeColor="textSecondary">
                    High-contrast deep slate and signal orange starter built
                    with Expo Router, large text, and 56px minimum touch
                    targets.
                  </ThemedText>

                  <View style={styles.metricsRow}>
                    <View
                      style={[
                        styles.metricBox,
                        { backgroundColor: theme.backgroundElement },
                      ]}>
                      <ThemedText
                        type="subtitle"
                        style={{ color: theme.accent }}>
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
                      <ThemedText
                        type="subtitle"
                        style={{ color: theme.accent }}>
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
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                    },
                  ]}>
                  <ThemedText type="subtitle">Appearance</ThemedText>
                  <ThemedText type="default" themeColor="textSecondary">
                    Follow the device setting or preview light and dark modes
                    right away.
                  </ThemedText>

                  <View style={styles.modeRow}>
                    {THEME_OPTIONS.map((option) => (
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
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                    },
                  ]}>
                  <ThemedText type="subtitle">Quick Actions</ThemedText>
                  <ThemedText type="default" themeColor="textSecondary">
                    Every button below meets the {TouchTarget.minHeight}px
                    minimum height. Taps recorded: {tapCount}.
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

                <DisasterGuidesSection />

                <GoBagChecklist />
              </>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>

      <SafetyCheckModal
        visible={safetyVisible}
        onClose={() => setSafetyVisible(false)}
        onCallHelp={() => {
          setSafetyVisible(false);
          handleCallHelp();
        }}
      />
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
  crisisScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.four,
  },
  toggleBar: {
    flexDirection: 'row',
    gap: Spacing.two,
    padding: Spacing.two,
    borderRadius: Radii.lg,
    borderWidth: 2,
  },
  toggleButton: {
    flex: 1,
  },
  crisisActions: {
    gap: Spacing.four,
  },
  hazardBanner: {
    padding: Spacing.four,
    borderRadius: Radii.lg,
    borderWidth: 3,
    gap: Spacing.two,
  },
  crisisButton: {
    minHeight: 72,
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
