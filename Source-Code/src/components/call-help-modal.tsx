import * as Location from 'expo-location';
import { useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/action-button';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radii, Spacing, TouchTarget } from '@/constants/theme';
import { HAZARD_QUESTIONS, useSafetyState } from '@/hooks/safety-state';
import { useTheme } from '@/hooks/use-theme';

const EMERGENCY_NUMBERS = [
  { number: '112', label: '112 · National Emergency' },
  { number: '101', label: '101 · Fire Services' },
  { number: '108', label: '108 · Ambulance' },
  { number: '1078', label: '1078 · Disaster Helpline (NDMA)' },
] as const;

type CallHelpModalProps = {
  visible: boolean;
  onClose: () => void;
};

export function CallHelpModal({ visible, onClose }: CallHelpModalProps) {
  const theme = useTheme();
  const { answers, hasHazard, isSafeToEnter } = useSafetyState();
  const [contacts, setContacts] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [locating, setLocating] = useState(false);

  const activeHazards = HAZARD_QUESTIONS.filter(
    (q) => answers[q.key] === 'yes'
  ).map((q) => q.label);

  const safetySummary = hasHazard
    ? `DO NOT ENTER — active hazards: ${activeHazards.join(', ')}`
    : isSafeToEnter
      ? 'SAFE TO ENTER — all 4 hazard checks answered No'
      : 'Safety check not finished yet';

  const smsBody = [
    'Emergency status from Slate Signal:',
    `Safety: ${safetySummary}`,
    coords
      ? `Location: ${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)} (https://maps.google.com/?q=${coords.lat},${coords.lng})`
      : 'Location: not attached',
    `Time: ${new Date().toLocaleString()}`,
  ].join('\n');

  const handleCall = async (num: string) => {
    const url = `tel:${num}`;
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Cannot place call', `Dial ${num} manually.`);
    }
  };

  const handleFetchLocation = async () => {
    setLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Location permission denied',
          'You can still send the SMS draft without coordinates.'
        );
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCoords({
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      });
    } catch {
      Alert.alert(
        'Location unavailable',
        'Could not fetch GPS right now. You can still send the SMS draft.'
      );
    } finally {
      setLocating(false);
    }
  };

  const handleOpenSms = async () => {
    const recipients = contacts.trim();
    const sep = Platform.OS === 'ios' ? '&' : '?';
    const url = `sms:${recipients}${sep}body=${encodeURIComponent(smsBody)}`;
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(
        'Could not open SMS app',
        'Copy the message draft below and send it manually.'
      );
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: theme.background }]}>
        <SafeAreaView style={styles.safeArea}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}>
            <View style={styles.content}>
              <View style={styles.header}>
                <ThemedText type="title">Call Help</ThemedText>
                <ThemedText type="default" themeColor="textSecondary">
                  One-tap emergency numbers for India, plus an SMS draft with
                  your safety status and location.
                </ThemedText>
              </View>

              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}>
                <ThemedText type="subtitle">Emergency Helplines</ThemedText>
                <View style={styles.callStack}>
                  {EMERGENCY_NUMBERS.map((item) => (
                    <ActionButton
                      key={item.number}
                      label={item.label}
                      variant={item.number === '112' ? 'primary' : 'secondary'}
                      onPress={() => void handleCall(item.number)}
                      style={styles.callButton}
                    />
                  ))}
                </View>
              </View>

              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}>
                <ThemedText type="subtitle">SMS Family Contacts</ThemedText>
                <ThemedText type="default" themeColor="textSecondary">
                  Enter one or more numbers separated by commas.
                </ThemedText>

                <TextInput
                  value={contacts}
                  onChangeText={setContacts}
                  placeholder="e.g. +919876543210, +919123456789"
                  placeholderTextColor={theme.textSecondary}
                  keyboardType="phone-pad"
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.backgroundElement,
                      borderColor: theme.border,
                      color: theme.text,
                    },
                  ]}
                />

                <ActionButton
                  label={
                    locating
                      ? 'Getting Location...'
                      : coords
                        ? `Location Attached (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`
                        : 'Attach My Location (Optional)'
                  }
                  variant="outline"
                  disabled={locating}
                  onPress={() => void handleFetchLocation()}
                />

                <View
                  style={[
                    styles.previewBox,
                    {
                      backgroundColor: theme.backgroundElement,
                      borderColor: hasHazard ? theme.accent : theme.border,
                    },
                  ]}>
                  <ThemedText type="smallBold">SMS Draft Preview</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {smsBody}
                  </ThemedText>
                </View>

                <ActionButton
                  label="Open SMS Draft to Family"
                  variant="primary"
                  onPress={() => void handleOpenSms()}
                />
              </View>

              <ActionButton
                label="Close Call Help"
                variant="secondary"
                onPress={onClose}
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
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
    paddingVertical: Spacing.four,
    alignItems: 'center',
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.four,
  },
  header: {
    gap: Spacing.two,
  },
  card: {
    padding: Spacing.four,
    borderRadius: Radii.lg,
    borderWidth: 2,
    gap: Spacing.three,
  },
  callStack: {
    gap: Spacing.three,
  },
  callButton: {
    minHeight: 64,
  },
  input: {
    minHeight: TouchTarget.minHeight,
    borderRadius: Radii.md,
    borderWidth: 2,
    paddingHorizontal: Spacing.three,
    fontSize: 18,
  },
  previewBox: {
    padding: Spacing.three,
    borderRadius: Radii.md,
    borderWidth: 2,
    gap: Spacing.one,
  },
});
