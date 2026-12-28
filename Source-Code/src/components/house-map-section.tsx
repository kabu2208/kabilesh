import { useState } from 'react';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ActionButton } from '@/components/action-button';
import { ThemedText } from '@/components/themed-text';
import { Radii, Spacing, TouchTarget } from '@/constants/theme';
import type { DamageRow, DamageSeverity, RoomRow } from '@/db';
import { useI18n } from '@/hooks/i18n';
import { useTheme } from '@/hooks/use-theme';
import { getWorstOpenSeverity } from '@/utils/house-map';

export { getWorstOpenSeverity };

type RoomFilter = 'all' | 'open' | 'clear';

type HouseMapSectionProps = {
  rooms: readonly RoomRow[];
  damages: readonly DamageRow[];
  selectedRoomId: number | null;
  onSelectRoom: (room: RoomRow) => void;
  onLogDamageForRoom: (room: RoomRow) => void;
  onAddRoom?: (name: string) => Promise<void>;
};

export function HouseMapSection({
  rooms,
  damages,
  selectedRoomId,
  onSelectRoom,
  onLogDamageForRoom,
  onAddRoom,
}: HouseMapSectionProps) {
  const theme = useTheme();
  const { t } = useI18n();
  const [newRoomName, setNewRoomName] = useState('');
  const [roomFilter, setRoomFilter] = useState<RoomFilter>('all');

  const filteredRooms = rooms.filter((room) => {
    if (roomFilter === 'all') return true;
    const { openCount } = getWorstOpenSeverity(room.id, damages);
    return roomFilter === 'open' ? openCount > 0 : openCount === 0;
  });

  const handleAdd = async () => {
    const trimmed = newRoomName.trim();
    if (!trimmed) {
      Alert.alert('Room name required', 'Enter a name for the new room.');
      return;
    }
    if (!onAddRoom) return;
    await onAddRoom(trimmed);
    setNewRoomName('');
  };

  const getTileColors = (severity: DamageSeverity | null) => {
    switch (severity) {
      case 'critical':
        return {
          bg: theme.accent,
          border: theme.accentPressed,
          text: theme.accentText,
          subText: theme.accentText,
          badge: 'CRITICAL',
        };
      case 'high':
        return {
          bg: theme.accentSoft,
          border: theme.accent,
          text: theme.text,
          subText: theme.accent,
          badge: 'HIGH',
        };
      case 'medium':
        return {
          bg: theme.backgroundSelected,
          border: '#D97706',
          text: theme.text,
          subText: '#D97706',
          badge: 'MEDIUM',
        };
      case 'low':
        return {
          bg: theme.backgroundElement,
          border: '#3B82F6',
          text: theme.text,
          subText: '#3B82F6',
          badge: 'LOW',
        };
      default:
        return {
          bg: theme.surface,
          border: theme.border,
          text: theme.text,
          subText: theme.textSecondary,
          badge: 'CLEAR',
        };
    }
  };

  const selectedRoom =
    rooms.find((r) => r.id === selectedRoomId) ?? rooms[0] ?? null;
  const selectedStats = selectedRoom
    ? getWorstOpenSeverity(selectedRoom.id, damages)
    : null;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}>
      <View style={styles.header}>
        <ThemedText type="subtitle">{t.houseMapTitle}</ThemedText>
        <ThemedText type="default" themeColor="textSecondary">
          Tap any room. Tile color reflects its worst open damage.
        </ThemedText>
      </View>

      {onAddRoom && (
        <View style={styles.addRoomRow}>
          <TextInput
            value={newRoomName}
            onChangeText={setNewRoomName}
            placeholder={t.addRoomPlaceholder}
            placeholderTextColor={theme.textSecondary}
            style={[
              styles.addRoomInput,
              {
                backgroundColor: theme.backgroundElement,
                borderColor: theme.border,
                color: theme.text,
              },
            ]}
          />
          <ActionButton
            label={t.addRoom}
            variant="secondary"
            onPress={() => void handleAdd()}
            style={styles.addRoomBtn}
          />
        </View>
      )}

      <View style={styles.legendRow}>
        {[
          { label: 'Clear', color: theme.border },
          { label: 'Low', color: '#3B82F6' },
          { label: 'Medium', color: '#D97706' },
          { label: 'High / Critical', color: theme.accent },
        ].map((item) => (
          <View key={item.label} style={styles.legendItem}>
            <View
              style={[styles.legendDot, { backgroundColor: item.color }]}
            />
            <ThemedText type="small" themeColor="textSecondary">
              {item.label}
            </ThemedText>
          </View>
        ))}
      </View>

      <View style={styles.filterRow}>
        {(['all', 'open', 'clear'] as const).map((mode) => (
          <ActionButton
            key={mode}
            label={
              mode === 'all'
                ? `All (${rooms.length})`
                : mode === 'open'
                  ? 'With Open Damage'
                  : 'Clear'
            }
            variant={roomFilter === mode ? 'primary' : 'outline'}
            selected={roomFilter === mode}
            onPress={() => setRoomFilter(mode)}
            style={styles.filterBtn}
          />
        ))}
      </View>

      <View style={styles.grid}>
        {filteredRooms.map((room) => {
          const { severity, openCount } = getWorstOpenSeverity(room.id, damages);
          const palette = getTileColors(severity);
          const isSelected = selectedRoom?.id === room.id;

          return (
            <Pressable
              key={room.id}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              onPress={() => onSelectRoom(room)}
              style={({ pressed }) => [
                styles.roomTile,
                {
                  backgroundColor: palette.bg,
                  borderColor: isSelected ? theme.text : palette.border,
                  borderWidth: isSelected ? 3 : 2,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}>
              <ThemedText
                type="defaultBold"
                style={{ color: palette.text }}>
                {room.name}
              </ThemedText>
              <ThemedText
                type="smallBold"
                style={{ color: palette.subText }}>
                {palette.badge}
                {openCount > 0 ? ` · ${openCount} open` : ''}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>

      {selectedRoom && (
        <View
          style={[
            styles.selectedBar,
            {
              backgroundColor: theme.backgroundElement,
              borderColor: theme.border,
            },
          ]}>
          <ThemedText type="defaultBold">
            Selected: {selectedRoom.name} ({selectedStats?.openCount ?? 0} open
            damage{(selectedStats?.openCount ?? 0) === 1 ? '' : 's'})
          </ThemedText>
          <ActionButton
            label={`Log Damage in ${selectedRoom.name}`}
            variant="primary"
            onPress={() => onLogDamageForRoom(selectedRoom)}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.four,
    borderRadius: Radii.lg,
    borderWidth: 2,
    gap: Spacing.three,
  },
  header: {
    gap: Spacing.one,
  },
  addRoomRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'center',
  },
  addRoomInput: {
    flex: 1,
    minHeight: TouchTarget.minHeight,
    borderRadius: Radii.md,
    borderWidth: 2,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  addRoomBtn: {
    minWidth: 112,
    paddingHorizontal: Spacing.three,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + 2,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: Radii.pill,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  filterBtn: {
    flexGrow: 1,
    minWidth: '30%',
  },
  roomTile: {
    flexGrow: 1,
    minWidth: '46%',
    minHeight: TouchTarget.minHeight + 24,
    padding: Spacing.three,
    borderRadius: Radii.md,
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  selectedBar: {
    padding: Spacing.three,
    borderRadius: Radii.md,
    borderWidth: 1,
    gap: Spacing.two,
  },
});
