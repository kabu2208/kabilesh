import * as Location from 'expo-location';
import * as SecureStore from 'expo-secure-store';
import { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/action-button';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radii, Spacing, TouchTarget } from '@/constants/theme';
import { useI18n } from '@/hooks/i18n';
import { HAZARD_QUESTIONS, useSafetyState } from '@/hooks/safety-state';
import { useTheme } from '@/hooks/use-theme';

const EMERGENCY_NUMBERS = [
  {
    number: '112',
    service: 'National Emergency',
    icon: '🆘',
    primary: true,
  },
  {
    number: '101',
    service: 'Fire Services',
    icon: '🚒',
    primary: false,
  },
  {
    number: '108',
    service: 'Ambulance',
    icon: '🚑',
    primary: false,
  },
  {
    number: '1078',
    service: 'NDMA Disaster',
    icon: '🛟',
    primary: false,
  },
] as const;

const FAMILY_CONTACTS_KEY = 'slate_signal_family_contacts';
let memoryContactsFallback = '';

type CallHelpModalProps = {
  visible: boolean;
  onClose: () => void;
};

export function CallHelpModal({ visible, onClose }: CallHelpModalProps) {
  const theme = useTheme();
  const { t } = useI18n();
  const { answers, hasHazard, isSafeToEnter } = useSafetyState();
  const [contacts, setContacts] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (Platform.OS === 'web') {
          if (active && memoryContactsFallback) {
            setContacts(memoryContactsFallback);
          }
          return;
        }
        const saved = await SecureStore.getItemAsync(FAMILY_CONTACTS_KEY);
        if (active && saved) {
          setContacts(saved);
        }
      } catch {
        // Ignore storage read errors silently.
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleContactsChange = (value: string) => {
    setContacts(value);
    if (Platform.OS === 'web') {
      memoryContactsFallback = value;
      return;
    }
    void SecureStore.setItemAsync(FAMILY_CONTACTS_KEY, value).catch(() => {});
  };

  const activeHazards = HAZARD_QUESTIONS.filter(
    (q) => answers[q.key] === 'yes'
  ).map((q) => q.label);

  const safetySummary = hasHazard
    ? `DO NOT ENTER — active hazards: ${activeHazards.join(', ')}`
    : isSafeToEnter
      ? 'SAFE TO ENTER — all 4 hazard checks answered No'
      : 'Safety check not finished yet';

  const statusBadge = hasHazard
    ? { label: t.doNotEnter, detail: activeHazards.join(' · '), urgent: true }
    : isSafeToEnter
      ? { label: 'SAFE TO ENTER', detail: 'All 4 checks answered No', urgent: false }
      : { label: 'CHECK PENDING', detail: 'Run Am I Safe check anytime', urgent: false };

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
              {/* Top Header */}
              <View style={styles.topRow}>
                <View style={styles.headerText}>
                  <View
                    style={[
                      styles.emergencyPill,
                      { backgroundColor: theme.accentSoft },
                    ]}>
                    <ThemedText type="smallBold" style={{ color: theme.accent }}>
                      SOS · INDIA HELPLINES
                    </ThemedText>
                  </View>
                  <ThemedText type="title">{t.callHelp}</ThemedText>
                </View>

                <ActionButton
                  label={t.closeLabel}
                  variant="secondary"
                  onPress={onClose}
                  style={styles.topCloseBtn}
                />
              </View>

              {/* Live Safety Status Banner */}
              <View
                style={[
                  styles.statusCard,
                  {
                    backgroundColor: statusBadge.urgent
                      ? theme.accentSoft
                      : theme.surface,
                    borderColor: statusBadge.urgent
                      ? theme.accent
                      : theme.border,
                  },
                ]}>
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor: statusBadge.urgent
                        ? theme.accent
                        : isSafeToEnter
                          ? '#16A34A'
                          : theme.textSecondary,
                    },
                  ]}
                />
                <View style={styles.statusBody}>
                  <ThemedText
                    type="defaultBold"
                    style={
                      statusBadge.urgent ? { color: theme.accent } : undefined
                    }>
                    {statusBadge.label}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {statusBadge.detail}
                  </ThemedText>
                </View>
              </View>

              {/* 2x2 Emergency Dial Grid */}
              <View style={styles.sectionBlock}>
                <ThemedText type="subtitle">{t.tapToDial}</ThemedText>
                <View style={styles.dialGrid}>
                  {EMERGENCY_NUMBERS.map((item) => {
                    const isPrimary = item.primary;
                    return (
                      <Pressable
                        key={item.number}
                        accessibilityRole="button"
                        accessibilityLabel={`Call ${item.number} ${item.service}`}
                        onPress={() => void handleCall(item.number)}
                        style={({ pressed }) => [
                          styles.dialTile,
                          {
                            backgroundColor: isPrimary
                              ? pressed
                                ? theme.accentPressed
                                : theme.accent
                              : pressed
                                ? theme.backgroundSelected
                                : theme.surface,
                            borderColor: isPrimary
                              ? theme.accentPressed
                              : theme.border,
                          },
                        ]}>
                        <View style={styles.dialTopRow}>
                          <ThemedText type="subtitle">{item.icon}</ThemedText>
                          <View
                            style={[
                              styles.callChip,
                              {
                                backgroundColor: isPrimary
                                  ? 'rgba(0,0,0,0.18)'
                                  : theme.accentSoft,
                              },
                            ]}>
                            <ThemedText
                              type="smallBold"
                              style={{
                                color: isPrimary
                                  ? theme.accentText
                                  : theme.accent,
                              }}>
                              CALL
                            </ThemedText>
                          </View>
                        </View>

                        <ThemedText
                          type="title"
                          style={{
                            color: isPrimary ? theme.accentText : theme.text,
                          }}>
                          {item.number}
                        </ThemedText>
                        <ThemedText
                          type="smallBold"
                          style={{
                            color: isPrimary
                              ? theme.accentText
                              : theme.textSecondary,
                          }}>
                          {item.service}
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* SMS Family Alert Card */}
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}>
                <View style={styles.smsHeaderRow}>
                  <ThemedText type="subtitle">{t.familySmsAlert}</ThemedText>
                  <View
                    style={[
                      styles.gpsChip,
                      {
                        backgroundColor: coords
                          ? theme.accentSoft
                          : theme.backgroundElement,
                        borderColor: coords ? theme.accent : theme.border,
                      },
                    ]}>
                    <ThemedText
                      type="smallBold"
                      style={{
                        color: coords ? theme.accent : theme.textSecondary,
                      }}>
                      {coords ? 'GPS ON' : 'NO GPS'}
                    </ThemedText>
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <ThemedText type="smallBold">
                    Family Phone Numbers (comma-separated)
                  </ThemedText>
                  <TextInput
                    value={contacts}
                    onChangeText={handleContactsChange}
                    placeholder="+919876543210, +919123456789"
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
                </View>

                <ActionButton
                  label={
                    locating
                      ? 'Getting GPS Location...'
                      : coords
                        ? `Refresh Location (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`
                        : 'Attach My GPS Location (Optional)'
                  }
                  variant="outline"
                  disabled={locating}
                  onPress={() => void handleFetchLocation()}
                />

                {/* Message-Bubble Draft Preview */}
                <View
                  style={[
                    styles.messageBubble,
                    {
                      backgroundColor: theme.backgroundElement,
                      borderLeftColor: hasHazard ? theme.accent : theme.border,
                    },
                  ]}>
                  <ThemedText type="smallBold" style={styles.bubbleLabel}>
                    Draft Message Preview
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {smsBody}
                  </ThemedText>
                </View>

                <ActionButton
                  label={t.openSmsDraft}
                  variant="primary"
                  onPress={() => void handleOpenSms()}
                  style={styles.sendSmsButton}
                />
              </View>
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
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  headerText: {
    flex: 1,
    gap: Spacing.two,
  },
  emergencyPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one + 2,
    borderRadius: Radii.pill,
  },
  topCloseBtn: {
    minWidth: 96,
    paddingHorizontal: Spacing.three,
  },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radii.lg,
    borderWidth: 2,
  },
  statusDot: {
    width: 14,
    height: 14,
    borderRadius: Radii.pill,
  },
  statusBody: {
    flex: 1,
    gap: 2,
  },
  sectionBlock: {
    gap: Spacing.two,
  },
  dialGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  dialTile: {
    flexGrow: 1,
    minWidth: '45%',
    minHeight: 132,
    padding: Spacing.three,
    borderRadius: Radii.lg,
    borderWidth: 2,
    justifyContent: 'space-between',
    gap: Spacing.one,
  },
  dialTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  callChip: {
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: Spacing.one,
    borderRadius: Radii.pill,
  },
  card: {
    padding: Spacing.four,
    borderRadius: Radii.lg,
    borderWidth: 2,
    gap: Spacing.three,
  },
  smsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  gpsChip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  inputGroup: {
    gap: Spacing.one + 2,
  },
  input: {
    minHeight: TouchTarget.minHeight,
    borderRadius: Radii.md,
    borderWidth: 2,
    paddingHorizontal: Spacing.three,
    fontSize: 18,
  },
  messageBubble: {
    padding: Spacing.three,
    borderRadius: Radii.md,
    borderLeftWidth: 4,
    gap: Spacing.one,
  },
  bubbleLabel: {
    marginBottom: 2,
  },
  sendSmsButton: {
    minHeight: 64,
  },
});
