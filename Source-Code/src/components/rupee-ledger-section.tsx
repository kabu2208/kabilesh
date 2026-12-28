import { useState } from 'react';
import { Alert, StyleSheet, TextInput, View } from 'react-native';

import { ActionButton } from '@/components/action-button';
import { ThemedText } from '@/components/themed-text';
import { Radii, Spacing, TouchTarget } from '@/constants/theme';
import type { LedgerEntryRow, LedgerKind } from '@/db';
import { useTheme } from '@/hooks/use-theme';
import { formatInr } from '@/utils/recovery';

const KIND_OPTIONS: readonly { kind: LedgerKind; label: string }[] = [
  { kind: 'loss', label: 'Loss' },
  { kind: 'repair', label: 'Repair Spend' },
  { kind: 'relief', label: 'Relief / Insurance' },
];

type RupeeLedgerSectionProps = {
  entries: readonly LedgerEntryRow[];
  onAddEntry: (input: {
    kind: LedgerKind;
    amount_inr: number;
    note: string;
  }) => Promise<void>;
  onDeleteEntry: (id: number) => Promise<void>;
};

export function RupeeLedgerSection({
  entries,
  onAddEntry,
  onDeleteEntry,
}: RupeeLedgerSectionProps) {
  const theme = useTheme();
  const [kind, setKind] = useState<LedgerKind>('loss');
  const [filterKind, setFilterKind] = useState<'all' | LedgerKind>('all');
  const [amountText, setAmountText] = useState('');
  const [note, setNote] = useState('');

  const visibleEntries = entries.filter((e) =>
    filterKind === 'all' ? true : e.kind === filterKind
  );

  const totals = entries.reduce(
    (acc, e) => {
      if (e.kind === 'loss') acc.losses += e.amount_inr;
      else if (e.kind === 'repair') acc.repairs += e.amount_inr;
      else acc.relief += e.amount_inr;
      return acc;
    },
    { losses: 0, repairs: 0, relief: 0 }
  );
  const netGap = totals.losses + totals.repairs - totals.relief;

  const handleAdd = async () => {
    const cleaned = Number(amountText.replace(/[^0-9.]/g, ''));
    if (!amountText.trim() || Number.isNaN(cleaned) || cleaned <= 0) {
      Alert.alert('Enter a valid amount', 'Amount must be greater than ₹0.');
      return;
    }
    await onAddEntry({
      kind,
      amount_inr: cleaned,
      note: note.trim() || `${KIND_OPTIONS.find((k) => k.kind === kind)?.label}`,
    });
    setAmountText('');
    setNote('');
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}>
      <View style={styles.header}>
        <ThemedText type="subtitle">
          Rupee Ledger (₹) · {entries.length}
        </ThemedText>
        <ThemedText type="default" themeColor="textSecondary">
          Track losses, repair spending, and relief or insurance received.
        </ThemedText>
      </View>

      <View style={styles.totalsGrid}>
        <View
          style={[
            styles.totalBox,
            { backgroundColor: theme.backgroundElement },
          ]}>
          <ThemedText type="small" themeColor="textSecondary">
            Losses
          </ThemedText>
          <ThemedText type="defaultBold">{formatInr(totals.losses)}</ThemedText>
        </View>
        <View
          style={[
            styles.totalBox,
            { backgroundColor: theme.backgroundElement },
          ]}>
          <ThemedText type="small" themeColor="textSecondary">
            Repair Spend
          </ThemedText>
          <ThemedText type="defaultBold">{formatInr(totals.repairs)}</ThemedText>
        </View>
        <View
          style={[
            styles.totalBox,
            { backgroundColor: theme.backgroundElement },
          ]}>
          <ThemedText type="small" themeColor="textSecondary">
            Relief / Claim
          </ThemedText>
          <ThemedText type="defaultBold">{formatInr(totals.relief)}</ThemedText>
        </View>
        <View
          style={[
            styles.totalBox,
            { backgroundColor: theme.accentSoft },
          ]}>
          <ThemedText type="smallBold" style={{ color: theme.accent }}>
            Net Gap
          </ThemedText>
          <ThemedText type="defaultBold" style={{ color: theme.accent }}>
            {formatInr(netGap)}
          </ThemedText>
        </View>
      </View>

      <View style={styles.kindRow}>
        {KIND_OPTIONS.map((opt) => (
          <ActionButton
            key={opt.kind}
            label={opt.label}
            variant={kind === opt.kind ? 'primary' : 'secondary'}
            selected={kind === opt.kind}
            onPress={() => setKind(opt.kind)}
            style={styles.kindButton}
          />
        ))}
      </View>

      <TextInput
        value={amountText}
        onChangeText={setAmountText}
        placeholder="Amount in ₹ (e.g. 12500)"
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
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="Note (e.g. Electrician bill / Flood relief)"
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

      <ActionButton
        label="Add Ledger Entry"
        variant="primary"
        onPress={() => void handleAdd()}
      />

      {entries.length > 0 && (
        <View style={styles.list}>
          <View style={styles.kindRow}>
            {(['all', 'loss', 'repair', 'relief'] as const).map((k) => (
              <ActionButton
                key={k}
                label={k === 'all' ? 'All' : k.toUpperCase()}
                variant={filterKind === k ? 'primary' : 'outline'}
                selected={filterKind === k}
                onPress={() => setFilterKind(k)}
                style={styles.kindButton}
              />
            ))}
          </View>
          {visibleEntries.slice(0, 8).map((entry) => (
            <View
              key={entry.id}
              style={[
                styles.entryRow,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.border,
                },
              ]}>
              <View style={styles.entryMeta}>
                <ThemedText type="defaultBold">
                  {formatInr(entry.amount_inr)} · {entry.kind.toUpperCase()}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {entry.note ?? '—'} ·{' '}
                  {new Date(entry.created_at).toLocaleDateString()}
                </ThemedText>
              </View>
              <ActionButton
                label="Delete"
                variant="outline"
                onPress={() => void onDeleteEntry(entry.id)}
                style={styles.deleteBtn}
              />
            </View>
          ))}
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
  totalsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  totalBox: {
    flexGrow: 1,
    minWidth: '45%',
    padding: Spacing.three,
    borderRadius: Radii.md,
    gap: 4,
  },
  kindRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  kindButton: {
    flexGrow: 1,
    minWidth: '30%',
  },
  input: {
    minHeight: TouchTarget.minHeight,
    borderRadius: Radii.md,
    borderWidth: 2,
    paddingHorizontal: Spacing.three,
    fontSize: 18,
  },
  list: {
    gap: Spacing.two,
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.three,
    borderRadius: Radii.md,
    borderWidth: 1,
    gap: Spacing.two,
  },
  entryMeta: {
    flex: 1,
    gap: 2,
  },
  deleteBtn: {
    minWidth: 88,
    paddingHorizontal: Spacing.two,
  },
});
