import { useState } from 'react';
import {
  Alert,
  Image,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { ActionButton } from '@/components/action-button';
import { ThemedText } from '@/components/themed-text';
import { Radii, Spacing, TouchTarget } from '@/constants/theme';
import type {
  DamageRow,
  PhotoRow,
  TimelineStage,
  UpdateRow,
} from '@/db';
import { useTheme } from '@/hooks/use-theme';
import { formatInr } from '@/utils/recovery';

const STAGES: readonly { stage: TimelineStage; label: string }[] = [
  { stage: 'found', label: 'Found' },
  { stage: 'inspected', label: 'Inspected' },
  { stage: 'repair_started', label: 'Repair Started' },
  { stage: 'fixed', label: 'Fixed' },
];

type DamageTimelineSectionProps = {
  damages: readonly DamageRow[];
  updates: readonly UpdateRow[];
  photos: readonly PhotoRow[];
  onAddUpdate: (input: {
    damage_id: number;
    stage: TimelineStage;
    body: string;
    cost_inr: number | null;
    photo_uri: string | null;
  }) => Promise<void>;
};

export function DamageTimelineSection({
  damages,
  updates,
  photos,
  onAddUpdate,
}: DamageTimelineSectionProps) {
  const theme = useTheme();
  const [selectedDamageId, setSelectedDamageId] = useState<number | null>(
    damages[0]?.id ?? null
  );
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'in_progress' | 'resolved'>('all');
  const [stage, setStage] = useState<TimelineStage>('inspected');
  const [note, setNote] = useState('');
  const [costText, setCostText] = useState('');

  const filteredDamages = damages.filter((d) =>
    statusFilter === 'all' ? true : d.status === statusFilter
  );

  const activeDamage =
    filteredDamages.find((d) => d.id === selectedDamageId) ??
    filteredDamages[0] ??
    damages[0] ??
    null;

  const activeUpdates = activeDamage
    ? updates.filter((u) => u.damage_id === activeDamage.id)
    : [];

  const latestPhoto = activeDamage
    ? photos.find((p) => p.damage_id === activeDamage.id) ?? photos[0] ?? null
    : null;

  const handleSave = async () => {
    if (!activeDamage) {
      Alert.alert('No damage selected', 'Log a damage item first.');
      return;
    }
    const parsedCost = costText.trim()
      ? Number(costText.replace(/[^0-9.]/g, ''))
      : null;
    if (costText.trim() && (parsedCost === null || Number.isNaN(parsedCost))) {
      Alert.alert('Invalid cost', 'Enter a valid numeric amount in rupees.');
      return;
    }
    await onAddUpdate({
      damage_id: activeDamage.id,
      stage,
      body:
        note.trim() ||
        `Stage updated to ${STAGES.find((s) => s.stage === stage)?.label ?? stage}.`,
      cost_inr: parsedCost,
      photo_uri: latestPhoto?.uri ?? null,
    });
    setNote('');
    setCostText('');
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}>
      <View style={styles.header}>
        <ThemedText type="subtitle">Damage Timeline</ThemedText>
        <ThemedText type="default" themeColor="textSecondary">
          Track each damage through Found, Inspected, Repair Started, and Fixed
          with notes, photos, and costs.
        </ThemedText>
      </View>

      {damages.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          Log a damage entry (or enable Demo Mode) to track its timeline.
        </ThemedText>
      ) : (
        <>
          <View style={styles.stageRow}>
            {(
              [
                { key: 'all', label: 'All' },
                { key: 'open', label: 'Open' },
                { key: 'in_progress', label: 'In Repair' },
                { key: 'resolved', label: 'Fixed' },
              ] as const
            ).map((opt) => (
              <ActionButton
                key={opt.key}
                label={opt.label}
                variant={statusFilter === opt.key ? 'primary' : 'outline'}
                selected={statusFilter === opt.key}
                onPress={() => setStatusFilter(opt.key)}
                style={styles.stageButton}
              />
            ))}
          </View>

          <View style={styles.damagePicker}>
            {filteredDamages.slice(0, 6).map((d) => (
              <ActionButton
                key={d.id}
                label={d.title}
                variant={activeDamage?.id === d.id ? 'primary' : 'secondary'}
                selected={activeDamage?.id === d.id}
                onPress={() => setSelectedDamageId(d.id)}
                style={styles.pickerButton}
              />
            ))}
          </View>

          <View style={styles.stageRow}>
            {STAGES.map((item) => (
              <ActionButton
                key={item.stage}
                label={item.label}
                variant={stage === item.stage ? 'primary' : 'outline'}
                selected={stage === item.stage}
                onPress={() => setStage(item.stage)}
                style={styles.stageButton}
              />
            ))}
          </View>

          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Timeline note (optional)"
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
            value={costText}
            onChangeText={setCostText}
            placeholder="Cost in ₹ (optional)"
            placeholderTextColor={theme.textSecondary}
            keyboardType="numeric"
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
            label="Add Timeline Step"
            variant="primary"
            onPress={() => void handleSave()}
          />

          <View style={styles.timelineList}>
            {activeUpdates.length === 0 ? (
              <ThemedText type="small" themeColor="textSecondary">
                No timeline entries yet for {activeDamage?.title}.
              </ThemedText>
            ) : (
              activeUpdates.map((entry) => (
                <View
                  key={entry.id}
                  style={[
                    styles.entryRow,
                    {
                      backgroundColor: theme.backgroundElement,
                      borderColor:
                        entry.stage === 'fixed' ? theme.accent : theme.border,
                    },
                  ]}>
                  <View style={[styles.dot, { backgroundColor: theme.accent }]} />
                  <View style={styles.entryBody}>
                    <ThemedText type="smallBold">
                      {(entry.stage ?? entry.kind).replace('_', ' ').toUpperCase()} ·{' '}
                      {new Date(entry.created_at).toLocaleString()}
                    </ThemedText>
                    <ThemedText type="default">{entry.body}</ThemedText>
                    {entry.cost_inr !== null && entry.cost_inr > 0 && (
                      <ThemedText type="smallBold" style={{ color: theme.accent }}>
                        Cost: {formatInr(entry.cost_inr)}
                      </ThemedText>
                    )}
                    {entry.photo_uri && (
                      <Image
                        source={{ uri: entry.photo_uri }}
                        style={styles.entryPhoto}
                      />
                    )}
                  </View>
                </View>
              ))
            )}
          </View>
        </>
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
  damagePicker: {
    gap: Spacing.two,
  },
  pickerButton: {
    minHeight: 56,
  },
  stageRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  stageButton: {
    flexGrow: 1,
    minWidth: '45%',
  },
  input: {
    minHeight: TouchTarget.minHeight,
    borderRadius: Radii.md,
    borderWidth: 2,
    paddingHorizontal: Spacing.three,
    fontSize: 18,
  },
  timelineList: {
    gap: Spacing.two,
  },
  entryRow: {
    flexDirection: 'row',
    padding: Spacing.three,
    borderRadius: Radii.md,
    borderWidth: 1,
    gap: Spacing.three,
    alignItems: 'flex-start',
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: Radii.pill,
    marginTop: 6,
  },
  entryBody: {
    flex: 1,
    gap: 4,
  },
  entryPhoto: {
    width: 84,
    height: 60,
    borderRadius: Radii.sm,
    marginTop: 4,
  },
});
