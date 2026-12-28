import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/action-button';
import { ThemedText } from '@/components/themed-text';
import {
  MaxContentWidth,
  Radii,
  Spacing,
  TouchTarget,
} from '@/constants/theme';
import { useAppLock } from '@/hooks/app-lock';
import { useTheme } from '@/hooks/use-theme';

const PIN_LENGTH = 4;
const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['Clear', '0', 'Del'],
] as const;

export function LockGate() {
  const router = useRouter();
  const theme = useTheme();
  const {
    isReady,
    isEnabled,
    hasPin,
    biometricsAvailable,
    biometricsEnabled,
    isLocked,
    emergencyBypass,
    verifyPin,
    authenticateWithBiometrics,
    enterEmergencyBypass,
    exitEmergencyBypass,
  } = useAppLock();

  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isReady || !isEnabled || !isLocked) {
    return null;
  }

  // Never block safety and emergency screens when bypass is active.
  if (emergencyBypass) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[
          styles.bypassBanner,
          { backgroundColor: theme.surface, borderBottomColor: theme.accent },
        ]}>
        <ThemedText type="smallBold" style={styles.bypassText}>
          Emergency Access Active (Safety unlocked)
        </ThemedText>
        <ActionButton
          label="Lock"
          variant="outline"
          onPress={() => {
            setPin('');
            setError(null);
            exitEmergencyBypass();
          }}
          style={styles.bypassButton}
        />
      </SafeAreaView>
    );
  }

  const handleDigit = async (digit: string) => {
    setError(null);
    if (digit === 'Clear') {
      setPin('');
      return;
    }
    if (digit === 'Del') {
      setPin((prev) => prev.slice(0, -1));
      return;
    }
    if (pin.length >= PIN_LENGTH) return;
    const next = `${pin}${digit}`;
    setPin(next);

    if (next.length === PIN_LENGTH) {
      const ok = await verifyPin(next);
      if (!ok) {
        setError('Incorrect PIN. Try again or use Emergency Access.');
        setPin('');
      }
    }
  };

  const handleEmergencyAccess = () => {
    setPin('');
    setError(null);
    enterEmergencyBypass();
    router.replace('/');
  };

  return (
    <View
      style={[
        styles.overlay,
        { backgroundColor: theme.background },
      ]}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.card}>
          <ThemedText type="title" style={styles.centerText}>
            App Locked
          </ThemedText>
          <ThemedText
            type="default"
            themeColor="textSecondary"
            style={styles.centerText}>
            Safety and emergency screens are always available below.
          </ThemedText>

          <ActionButton
            label="Emergency & Safety Access (Skip Lock)"
            variant="primary"
            onPress={handleEmergencyAccess}
            style={styles.emergencyButton}
          />

          {hasPin && (
            <>
              <View style={styles.dotsRow}>
                {Array.from({ length: PIN_LENGTH }).map((_, index) => {
                  const filled = index < pin.length;
                  return (
                    <View
                      key={index}
                      style={[
                        styles.dot,
                        {
                          backgroundColor: filled
                            ? theme.accent
                            : theme.backgroundElement,
                          borderColor: filled ? theme.accent : theme.border,
                        },
                      ]}
                    />
                  );
                })}
              </View>

              {error && (
                <ThemedText
                  type="smallBold"
                  style={[styles.centerText, { color: theme.accent }]}>
                  {error}
                </ThemedText>
              )}

              <View style={styles.keypad}>
                {KEYPAD_ROWS.map((row, rowIdx) => (
                  <View key={rowIdx} style={styles.keypadRow}>
                    {row.map((key) => (
                      <Pressable
                        key={key}
                        accessibilityRole="button"
                        onPress={() => handleDigit(key)}
                        style={({ pressed }) => [
                          styles.keyButton,
                          {
                            backgroundColor: pressed
                              ? theme.backgroundSelected
                              : theme.surface,
                            borderColor: theme.border,
                          },
                        ]}>
                        <ThemedText type="subtitle">{key}</ThemedText>
                      </Pressable>
                    ))}
                  </View>
                ))}
              </View>
            </>
          )}

          {biometricsEnabled && biometricsAvailable && (
            <ActionButton
              label="Unlock with Fingerprint"
              variant="secondary"
              onPress={async () => {
                setError(null);
                const ok = await authenticateWithBiometrics();
                if (!ok) {
                  setError('Biometric unlock cancelled. You can use PIN or Emergency Access.');
                }
              }}
            />
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
    elevation: 100,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
  },
  safeArea: {
    width: '100%',
    maxWidth: MaxContentWidth,
    justifyContent: 'center',
  },
  card: {
    width: '100%',
    gap: Spacing.three,
  },
  centerText: {
    textAlign: 'center',
  },
  emergencyButton: {
    minHeight: 64,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: Radii.pill,
    borderWidth: 2,
  },
  keypad: {
    gap: Spacing.two,
  },
  keypadRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  keyButton: {
    flex: 1,
    minHeight: TouchTarget.minHeight + 4,
    borderRadius: Radii.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bypassBanner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 90,
    elevation: 90,
    borderBottomWidth: 2,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  bypassText: {
    flex: 1,
  },
  bypassButton: {
    minWidth: 88,
    paddingHorizontal: Spacing.three,
  },
});
