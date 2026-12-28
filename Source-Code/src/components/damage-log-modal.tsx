import { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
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
import type { DamageSeverity, DamageType, RoomRow } from '@/db';
import { useTheme } from '@/hooks/use-theme';

const DAMAGE_TYPES: readonly { type: DamageType; icon: string; label: string }[] = [
  { type: 'water', icon: '💧', label: 'Water Leak' },
  { type: 'crack', icon: '🧱', label: 'Wall Crack' },
  { type: 'fire', icon: '🔥', label: 'Fire / Smoke' },
  { type: 'electrical', icon: '⚡', label: 'Electrical' },
  { type: 'roof', icon: '🏠', label: 'Roof Damage' },
  { type: 'glass', icon: '🪟', label: 'Broken Glass' },
  { type: 'debris', icon: '🪨', label: 'Debris' },
  { type: 'other', icon: '⚠️', label: 'Other' },
];

const SEVERITIES: readonly { value: DamageSeverity; icon: string; label: string }[] = [
  { value: 'low', icon: '●', label: 'Low' },
  { value: 'medium', icon: '▲', label: 'Medium' },
  { value: 'high', icon: '◆', label: 'High' },
  { value: 'critical', icon: '⛔', label: 'Critical' },
];

type DamageLogModalProps = {
  visible: boolean;
  rooms: readonly RoomRow[];
  initialRoomId: number | null;
  onClose: () => void;
  onSave: (input: {
    room_id: number | null;
    title: string;
    description: string;
    damage_type: DamageType;
    severity: DamageSeverity;
  }) => Promise<void>;
  onOpenCamera: () => void;
};

export function DamageLogModal({
  visible,
  rooms,
  initialRoomId,
  onClose,
  onSave,
  onOpenCamera,
}: DamageLogModalProps) {
  const theme = useTheme();
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(
    initialRoomId ?? rooms[0]?.id ?? null
  );
  const [damageType, setDamageType] = useState<DamageType>('water');
  const [severity, setSeverity] = useState<DamageSeverity>('medium');
  const [title, setTitle] = useState('');
  const [titleCustomized, setTitleCustomized] = useState(false);
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const buildAutoTitle = (type: DamageType, roomId: number | null) => {
    const typeLabel =
      DAMAGE_TYPES.find((t) => t.type === type)?.label ?? 'Damage';
    const roomName = rooms.find((r) => r.id === roomId)?.name;
    return roomName ? `${typeLabel} — ${roomName}` : typeLabel;
  };

  useEffect(() => {
    if (!visible) return;
    const nextRoomId = initialRoomId ?? rooms[0]?.id ?? null;
    setSelectedRoomId(nextRoomId);
    setDamageType('water');
    setSeverity('medium');
    setTitleCustomized(false);
    setTitle(buildAutoTitle('water', nextRoomId));
    setDescription('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, initialRoomId]);

  const handleSelectType = (nextType: DamageType) => {
    setDamageType(nextType);
    if (!titleCustomized) {
      setTitle(buildAutoTitle(nextType, selectedRoomId));
    }
  };

  const handleSelectRoom = (nextRoomId: number) => {
    setSelectedRoomId(nextRoomId);
    if (!titleCustomized) {
      setTitle(buildAutoTitle(damageType, nextRoomId));
    }
  };

  const handleSave = async () => {
    const finalTitle = title.trim() || buildAutoTitle(damageType, selectedRoomId);
    setSaving(true);
    try {
      await onSave({
        room_id: selectedRoomId,
        title: finalTitle,
        description: description.trim(),
        damage_type: damageType,
        severity,
      });
      onClose();
    } catch {
      Alert.alert('Save failed', 'Could not log damage entry.');
    } finally {
      setSaving(false);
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
                <ThemedText type="title">Log Damage</ThemedText>
                <ThemedText type="default" themeColor="textSecondary">
                  Tap a damage icon and room to auto-fill the title, then choose
                  severity.
                </ThemedText>
              </View>

              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}>
                <ThemedText type="subtitle">Damage Type</ThemedText>
                <View style={styles.tileGrid}>
                  {DAMAGE_TYPES.map((item) => {
                    const selected = damageType === item.type;
                    return (
                      <Pressable
                        key={item.type}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => handleSelectType(item.type)}
                        style={({ pressed }) => [
                          styles.iconTile,
                          {
                            backgroundColor: selected
                              ? theme.accentSoft
                              : theme.backgroundElement,
                            borderColor: selected ? theme.accent : theme.border,
                            opacity: pressed ? 0.85 : 1,
                          },
                        ]}>
                        <ThemedText type="subtitle">{item.icon}</ThemedText>
                        <ThemedText
                          type="smallBold"
                          style={selected ? { color: theme.accent } : undefined}>
                          {item.label}
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}>
                <ThemedText type="subtitle">Severity</ThemedText>
                <View style={styles.tileGrid}>
                  {SEVERITIES.map((item) => {
                    const selected = severity === item.value;
                    return (
                      <Pressable
                        key={item.value}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => setSeverity(item.value)}
                        style={({ pressed }) => [
                          styles.severityTile,
                          {
                            backgroundColor: selected
                              ? theme.accent
                              : theme.backgroundElement,
                            borderColor: selected ? theme.accent : theme.border,
                            opacity: pressed ? 0.85 : 1,
                          },
                        ]}>
                        <ThemedText
                          type="defaultBold"
                          style={{
                            color: selected ? theme.accentText : theme.text,
                          }}>
                          {item.icon} {item.label}
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}>
                <ThemedText type="subtitle">Room & Title (Auto-filled)</ThemedText>

                <View style={styles.roomRow}>
                  {rooms.map((room) => (
                    <ActionButton
                      key={room.id}
                      label={room.name}
                      variant={selectedRoomId === room.id ? 'primary' : 'secondary'}
                      selected={selectedRoomId === room.id}
                      onPress={() => handleSelectRoom(room.id)}
                      style={styles.roomChip}
                    />
                  ))}
                </View>

                <TextInput
                  value={title}
                  onChangeText={(text) => {
                    setTitleCustomized(true);
                    setTitle(text);
                  }}
                  placeholder="Damage title"
                  placeholderTextColor={theme.textSecondary}
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.backgroundElement,
                      borderColor: theme.border,
                      color: theme.text,
                    },
                  ]}
                />

                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Optional notes"
                  placeholderTextColor={theme.textSecondary}
                  multiline
                  style={[
                    styles.input,
                    styles.multiline,
                    {
                      backgroundColor: theme.backgroundElement,
                      borderColor: theme.border,
                      color: theme.text,
                    },
                  ]}
                />
              </View>

              <View style={styles.footerStack}>
                <ActionButton
                  label={saving ? 'Saving...' : 'Save Damage Entry'}
                  variant="primary"
                  disabled={saving}
                  onPress={() => void handleSave()}
                />
                <ActionButton
                  label="Open 3-Shot Damage Camera"
                  variant="outline"
                  onPress={() => {
                    onClose();
                    onOpenCamera();
                  }}
                />
                <ActionButton
                  label="Cancel"
                  variant="secondary"
                  onPress={onClose}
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
  header: {
    gap: Spacing.two,
  },
  card: {
    padding: Spacing.four,
    borderRadius: Radii.lg,
    borderWidth: 2,
    gap: Spacing.three,
  },
  tileGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  iconTile: {
    flexGrow: 1,
    minWidth: '45%',
    minHeight: TouchTarget.minHeight + 20,
    padding: Spacing.two,
    borderRadius: Radii.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
  },
  severityTile: {
    flexGrow: 1,
    minWidth: '45%',
    minHeight: TouchTarget.minHeight,
    padding: Spacing.two,
    borderRadius: Radii.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roomRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  roomChip: {
    flexGrow: 1,
    minWidth: '45%',
  },
  input: {
    minHeight: TouchTarget.minHeight,
    borderRadius: Radii.md,
    borderWidth: 2,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 18,
  },
  multiline: {
    minHeight: 88,
    textAlignVertical: 'top',
  },
  footerStack: {
    gap: Spacing.three,
    paddingBottom: Spacing.four,
  },
});
