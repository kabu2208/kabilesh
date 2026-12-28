import { describe, expect, it } from '@jest/globals';

import type { DamageRow } from '@/db/schema';
import {
  computeRecoveryScore,
  formatInr,
  getRecoveryBadgeLabel,
  rankOpenDamages,
} from '@/utils/recovery';

function makeDamage(overrides: Partial<DamageRow>): DamageRow {
  return {
    id: 1,
    room_id: 1,
    title: 'Sample Damage',
    description: null,
    damage_type: 'other',
    severity: 'low',
    status: 'open',
    created_at: '2026-12-20T00:00:00.000Z',
    updated_at: '2026-12-20T00:00:00.000Z',
    ...overrides,
  };
}

describe('computeRecoveryScore', () => {
  it('returns 100% when there are no damages', () => {
    const score = computeRecoveryScore([]);
    expect(score.percentage).toBe(100);
    expect(score.openCount).toBe(0);
    expect(score.totalWeight).toBe(0);
  });

  it('weights low=1, medium=2, high=3, critical=3', () => {
    const damages: DamageRow[] = [
      makeDamage({ id: 1, severity: 'low', status: 'resolved' }), // weight 1 fixed
      makeDamage({ id: 2, severity: 'medium', status: 'open' }), // weight 2 open
      makeDamage({ id: 3, severity: 'high', status: 'open' }), // weight 3 open
      makeDamage({ id: 4, severity: 'critical', status: 'open' }), // weight 3 open
    ];
    const score = computeRecoveryScore(damages);
    expect(score.totalWeight).toBe(9);
    expect(score.fixedWeight).toBe(1);
    expect(score.percentage).toBe(Math.round((1 / 9) * 100));
    expect(score.severeCount).toBe(2);
    expect(score.openCount).toBe(3);
    expect(score.fixedCount).toBe(1);
  });

  it('counts in_progress damages at 40% of weight', () => {
    const damages: DamageRow[] = [
      makeDamage({ id: 1, severity: 'high', status: 'in_progress' }), // 3 * 0.4 = 1.2
      makeDamage({ id: 2, severity: 'medium', status: 'open' }), // 2 open
    ];
    const score = computeRecoveryScore(damages);
    expect(score.totalWeight).toBe(5);
    expect(score.inRepairCount).toBe(1);
    expect(score.percentage).toBe(Math.round((1.2 / 5) * 100));
  });
});

describe('rankOpenDamages', () => {
  const now = Date.parse('2026-12-28T00:00:00.000Z');

  it('excludes resolved damages', () => {
    const ranked = rankOpenDamages(
      [
        makeDamage({ id: 1, status: 'resolved', severity: 'critical' }),
        makeDamage({ id: 2, status: 'open', severity: 'low' }),
      ],
      now
    );
    expect(ranked).toHaveLength(1);
    expect(ranked[0].damage.id).toBe(2);
  });

  it('ranks high safety risk electrical critical ahead of minor debris', () => {
    const ranked = rankOpenDamages(
      [
        makeDamage({
          id: 1,
          title: 'Small debris',
          damage_type: 'debris',
          severity: 'low',
          created_at: '2026-12-27T00:00:00.000Z',
        }),
        makeDamage({
          id: 2,
          title: 'Flooded panel',
          damage_type: 'electrical',
          severity: 'critical',
          created_at: '2026-12-22T00:00:00.000Z',
        }),
      ],
      now
    );
    expect(ranked[0].damage.id).toBe(2);
    expect(ranked[0].daysWaiting).toBe(6);
    expect(ranked[0].reason).toContain('electrical');
    expect(ranked[0].reason).toContain('waiting 6 days');
  });

  it('breaks ties by days waiting', () => {
    const ranked = rankOpenDamages(
      [
        makeDamage({
          id: 1,
          damage_type: 'water',
          severity: 'medium',
          created_at: '2026-12-27T00:00:00.000Z',
        }),
        makeDamage({
          id: 2,
          damage_type: 'water',
          severity: 'medium',
          created_at: '2026-12-20T00:00:00.000Z',
        }),
      ],
      now
    );
    expect(ranked[0].damage.id).toBe(2);
  });
});

describe('formatInr', () => {
  it('formats rupees with ₹ symbol', () => {
    expect(formatInr(12500)).toBe('₹12,500');
    expect(formatInr(-500)).toBe('-₹500');
  });
});

describe('getRecoveryBadgeLabel', () => {
  it('maps recovery percentages to readable status labels', () => {
    expect(getRecoveryBadgeLabel(95)).toBe('Nearly Restored');
    expect(getRecoveryBadgeLabel(70)).toBe('Good Progress');
    expect(getRecoveryBadgeLabel(40)).toBe('Repairs Underway');
    expect(getRecoveryBadgeLabel(10)).toBe('Needs Attention');
  });
});

describe('rankOpenDamages edge cases', () => {
  it('handles invalid created_at timestamps without NaN', () => {
    const ranked = rankOpenDamages([
      makeDamage({ id: 1, created_at: 'invalid-date', severity: 'low' }),
    ]);
    expect(ranked[0].daysWaiting).toBe(0);
    expect(Number.isNaN(ranked[0].score)).toBe(false);
  });
});
