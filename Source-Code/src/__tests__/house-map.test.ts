import { describe, expect, it } from '@jest/globals';

import type { DamageRow } from '@/db/schema';
import { getWorstOpenSeverity } from '@/utils/house-map';

function makeDamage(overrides: Partial<DamageRow>): DamageRow {
  return {
    id: 1,
    room_id: 1,
    title: 'Sample',
    description: null,
    damage_type: 'water',
    severity: 'low',
    status: 'open',
    created_at: '2026-12-20T00:00:00.000Z',
    updated_at: '2026-12-20T00:00:00.000Z',
    ...overrides,
  };
}

describe('getWorstOpenSeverity', () => {
  it('returns null and 0 when a room has no open damages', () => {
    const result = getWorstOpenSeverity(1, [
      makeDamage({ room_id: 1, status: 'resolved', severity: 'critical' }),
      makeDamage({ room_id: 2, status: 'open', severity: 'high' }),
    ]);
    expect(result).toEqual({ severity: null, openCount: 0 });
  });

  it('returns the highest open severity and open count for a room', () => {
    const result = getWorstOpenSeverity(1, [
      makeDamage({ id: 1, room_id: 1, severity: 'low', status: 'open' }),
      makeDamage({ id: 2, room_id: 1, severity: 'critical', status: 'in_progress' }),
      makeDamage({ id: 3, room_id: 1, severity: 'medium', status: 'open' }),
      makeDamage({ id: 4, room_id: 1, severity: 'high', status: 'resolved' }),
    ]);
    expect(result).toEqual({ severity: 'critical', openCount: 3 });
  });
});
