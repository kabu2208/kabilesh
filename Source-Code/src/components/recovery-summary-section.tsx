import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radii, Spacing } from '@/constants/theme';
import type { DamageRow, LedgerEntryRow, UpdateRow } from '@/db';
import { useTheme } from '@/hooks/use-theme';
import {
  computeRecoveryScore,
  formatInr,
  getRecoveryBadgeLabel,
  rankOpenDamages,
} from '@/utils/recovery';

type RecoverySummarySectionProps = {
  damages: readonly DamageRow[];
  ledger: readonly LedgerEntryRow[];
  updates: readonly UpdateRow[];
};

export function RecoverySummarySection({
  damages,
  ledger,
  updates,
}: RecoverySummarySectionProps) {
  const theme = useTheme();
  const score = computeRecoveryScore(damages);
  const ranked = rankOpenDamages(damages);
  const fixFirst = ranked[0] ?? null;

  const money = ledger.reduce(
    (acc, e) => {
      if (e.kind === 'loss') acc.losses += e.amount_inr;
      else if (e.kind === 'repair') acc.repairs += e.amount_inr;
      else acc.relief += e.amount_inr;
      return acc;
    },
    { losses: 0, repairs: 0, relief: 0 }
  );

  const lastUpdateTs =
    updates[0]?.created_at ?? damages[0]?.updated_at ?? null;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}>
      <View style={styles.header}>
        <ThemedText type="subtitle">Recovery Summary</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Last update:{' '}
          {lastUpdateTs
            ? new Date(lastUpdateTs).toLocaleString()
            : 'No updates recorded yet'}
        </ThemedText>
      </View>

      {/* Weighted Recovery Percentage Ring (Prompt 18) */}
      <View style={styles.ringRow}>
        <View
          style={[
            styles.ringOuter,
            {
              borderColor:
                score.percentage >= 80
                  ? '#16A34A'
                  : score.percentage >= 40
                    ? '#D97706'
                    : theme.accent,
              backgroundColor: theme.backgroundElement,
            },
          ]}>
          <ThemedText type="title" style={{ color: theme.accent }}>
            {score.percentage}%
          </ThemedText>
          <ThemedText type="smallBold" themeColor="textSecondary">
            Recovered
          </ThemedText>
        </View>

        <View style={styles.ringMeta}>
          <ThemedText type="defaultBold">
            {getRecoveryBadgeLabel(score.percentage)}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Weighted by severity (1, 2, 3). In-repair counts 40%.
          </ThemedText>
          <ThemedText type="smallBold">
            Fixed weight: {score.fixedWeight} / {score.totalWeight}
          </ThemedText>
        </View>
      </View>

      {/* Summary Counts (Prompt 19) */}
      <View style={styles.statsGrid}>
        <View
          style={[
            styles.statBox,
            { backgroundColor: theme.backgroundElement },
          ]}>
          <ThemedText type="subtitle">{score.openCount}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Open
          </ThemedText>
        </View>
        <View
          style={[
            styles.statBox,
            { backgroundColor: theme.backgroundElement },
          ]}>
          <ThemedText type="subtitle">{score.inRepairCount}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            In repair
          </ThemedText>
        </View>
        <View
          style={[
            styles.statBox,
            { backgroundColor: theme.backgroundElement },
          ]}>
          <ThemedText type="subtitle">{score.fixedCount}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Fixed
          </ThemedText>
        </View>
        <View
          style={[styles.statBox, { backgroundColor: theme.accentSoft }]}>
          <ThemedText type="subtitle" style={{ color: theme.accent }}>
            {score.severeCount}
          </ThemedText>
          <ThemedText type="smallBold" style={{ color: theme.accent }}>
            Severe
          </ThemedText>
        </View>
      </View>

      {/* Money Totals (Prompt 19) */}
      <View
        style={[
          styles.moneyBox,
          {
            backgroundColor: theme.backgroundElement,
            borderColor: theme.border,
          },
        ]}>
        <ThemedText type="smallBold">
          Losses: {formatInr(money.losses)} · Repair: {formatInr(money.repairs)}{' '}
          · Relief: {formatInr(money.relief)}
        </ThemedText>
      </View>

      {/* Fix This First Priority Ranking (Prompt 20) */}
      {fixFirst ? (
        <View
          style={[
            styles.priorityCard,
            {
              backgroundColor: theme.accentSoft,
              borderColor: theme.accent,
            },
          ]}>
          <ThemedText type="smallBold" style={{ color: theme.accent }}>
            FIX THIS FIRST · SCORE {fixFirst.score}
          </ThemedText>
          <ThemedText type="subtitle">{fixFirst.damage.title}</ThemedText>
          <ThemedText type="default">{fixFirst.reason}</ThemedText>

          {ranked.length > 1 && (
            <View style={styles.nextList}>
              <ThemedText type="smallBold" themeColor="textSecondary">
                Next priorities:
              </ThemedText>
              {ranked.slice(1, 4).map((item, idx) => (
                <ThemedText
                  key={item.damage.id}
                  type="small"
                  themeColor="textSecondary">
                  {idx + 2}. {item.damage.title} — {item.reason} (score{' '}
                  {item.score})
                </ThemedText>
              ))}
            </View>
          )}
        </View>
      ) : (
        <View
          style={[
            styles.moneyBox,
            {
              backgroundColor: theme.backgroundElement,
              borderColor: theme.border,
            },
          ]}>
          <ThemedText type="defaultBold">
            No open damages to prioritize right now.
          </ThemedText>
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
    gap: 4,
  },
  ringRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  ringOuter: {
    width: 132,
    height: 132,
    borderRadius: Radii.pill,
    borderWidth: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringMeta: {
    flex: 1,
    gap: Spacing.one,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  statBox: {
    flexGrow: 1,
    minWidth: '22%',
    padding: Spacing.three,
    borderRadius: Radii.md,
    alignItems: 'center',
    gap: 2,
  },
  moneyBox: {
    padding: Spacing.three,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  priorityCard: {
    padding: Spacing.three,
    borderRadius: Radii.md,
    borderWidth: 2,
    gap: Spacing.one,
  },
  nextList: {
    marginTop: Spacing.two,
    gap: 4,
  },
});
