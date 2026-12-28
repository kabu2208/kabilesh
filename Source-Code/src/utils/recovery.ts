import type { DamageRow, DamageSeverity, DamageType } from '@/db/schema';

export const SEVERITY_WEIGHT: Record<DamageSeverity, number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 3,
};

const SAFETY_RISK_BONUS: Partial<Record<DamageType, number>> = {
  electrical: 40,
  fire: 40,
  crack: 30,
  roof: 25,
  water: 20,
  glass: 18,
  debris: 12,
  other: 5,
};

export interface RecoveryScoreResult {
  percentage: number;
  fixedWeight: number;
  inRepairWeight: number;
  totalWeight: number;
  fixedCount: number;
  inRepairCount: number;
  openCount: number;
  severeCount: number;
}

/**
 * Weighted recovery percentage (Prompt 18):
 *   low = 1, medium = 2, high = 3, critical = 3
 *   resolved contributes 100% of its weight, in_progress contributes 40%.
 */
export function computeRecoveryScore(
  damages: readonly DamageRow[]
): RecoveryScoreResult {
  let fixedWeight = 0;
  let inRepairWeight = 0;
  let totalWeight = 0;
  let fixedCount = 0;
  let inRepairCount = 0;
  let openCount = 0;
  let severeCount = 0;

  for (const d of damages) {
    const w = SEVERITY_WEIGHT[d.severity] ?? 1;
    totalWeight += w;

    if (d.severity === 'high' || d.severity === 'critical') {
      severeCount += 1;
    }

    if (d.status === 'resolved') {
      fixedWeight += w;
      fixedCount += 1;
    } else if (d.status === 'in_progress') {
      inRepairWeight += w;
      inRepairCount += 1;
    } else {
      openCount += 1;
    }
  }

  const percentage =
    totalWeight === 0
      ? 100
      : Math.round(((fixedWeight + inRepairWeight * 0.4) / totalWeight) * 100);

  return {
    percentage: Math.min(100, Math.max(0, percentage)),
    fixedWeight,
    inRepairWeight,
    totalWeight,
    fixedCount,
    inRepairCount,
    openCount,
    severeCount,
  };
}

export interface RankedDamage {
  damage: DamageRow;
  score: number;
  safetyRisk: number;
  daysWaiting: number;
  reason: string;
}

/**
 * Ranks open/in-progress damages by safety risk, severity weight (1/2/3),
 * and days waiting (Prompt 20).
 */
export function rankOpenDamages(
  damages: readonly DamageRow[],
  nowMs: number = Date.now()
): RankedDamage[] {
  const active = damages.filter((d) => d.status !== 'resolved');

  return active
    .map((damage) => {
      const safetyRisk = damage.damage_type
        ? (SAFETY_RISK_BONUS[damage.damage_type] ?? 5)
        : 5;
      const severityWeight = SEVERITY_WEIGHT[damage.severity] ?? 1;
      const severityPoints =
        damage.severity === 'critical'
          ? 40
          : damage.severity === 'high'
            ? 30
            : damage.severity === 'medium'
              ? 18
              : 8;

      const createdMs = Date.parse(damage.created_at);
      const rawDays = Number.isNaN(createdMs)
        ? 0
        : Math.max(0, Math.floor((nowMs - createdMs) / (24 * 60 * 60 * 1000)));
      const waitingPoints = Math.min(rawDays * 2, 30);

      const score = safetyRisk + severityPoints + waitingPoints;

      const parts: string[] = [];
      if (safetyRisk >= 25) {
        parts.push(`high safety risk (${damage.damage_type})`);
      }
      parts.push(`${damage.severity} severity (weight ${severityWeight})`);
      parts.push(
        rawDays === 1 ? 'waiting 1 day' : `waiting ${rawDays} days`
      );

      return {
        damage,
        score,
        safetyRisk,
        daysWaiting: rawDays,
        reason: parts.join(' · '),
      };
    })
    .sort((a, b) => b.score - a.score);
}

export function formatInr(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.round(Math.abs(amount));
  return `${sign}₹${abs.toLocaleString('en-IN')}`;
}

export function getRecoveryBadgeLabel(percentage: number): string {
  if (percentage >= 90) return 'Nearly Restored';
  if (percentage >= 60) return 'Good Progress';
  if (percentage >= 25) return 'Repairs Underway';
  return 'Needs Attention';
}
