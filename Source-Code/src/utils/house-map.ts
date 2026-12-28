import type { DamageRow, DamageSeverity } from '@/db/schema';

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
