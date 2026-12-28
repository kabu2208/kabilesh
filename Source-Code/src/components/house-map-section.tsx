import { Pressable, StyleSheet, View } from 'react-native';

import { ActionButton } from '@/components/action-button';
import { ThemedText } from '@/components/themed-text';
import { Radii, Spacing, TouchTarget } from '@/constants/theme';
import type { DamageRow, DamageSeverity, RoomRow } from '@/db';
import { useTheme } from '@/hooks/use-theme';

const SEVERITY_RANK: Record<DamageSeverity, number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

export function getWorstOpenSeverity(
  roomId: number,
  damages: readonly DamageRow[]
): { severity: DamageSeverity | null; openCount: number } {
  let worst: DamageSeverity | null = null;
  let openCount = 0;

  for (const d of damages) {
    if (d.room_id === roomId && d.status !== 'resolved') {
      openCount += 1;
      if (!worst || SEVERITY_RANK[d.severity] > SEVERITY_RANK[worst]) {
        worst = d.severity;
      }
    }
  }

  return { severity: worst, openCount };
}

type HouseMapSectionProps = {
  rooms: readonly RoomRow[];
  damages: readonly DamageRow[];
  selectedRoomId: number | null;
  onSelectRoom: (room: RoomRow) => void;
  onLogDamageForRoom: (room: RoomRow) => void;
};

export function HouseMapSection({
  rooms,
  damages,
  selectedRoomId,
  onSelectRoom,
  onLogDamageForRoom,
}: HouseMapSectionProps) {
  const theme = useTheme();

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
        <ThemedText type="subtitle">House Map</ThemedText>
        <ThemedText type="default" themeColor="textSecondary">
          Tap any room. Tile color reflects its worst open damage.
        </ThemedText>
      </View>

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

      <View style={styles.grid}>
        {rooms.map((room) => {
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
