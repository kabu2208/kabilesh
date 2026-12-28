import { describe, expect, it } from '@jest/globals';

import { DISASTER_GUIDES } from '@/data/ndma-guides';
import { parseExpiryDate } from '@/utils/dates';

describe('DISASTER_GUIDES (NDMA India)', () => {
  it('includes all four required disasters offline', () => {
    const ids = DISASTER_GUIDES.map((g) => g.id).sort();
    expect(ids).toEqual(['cyclone', 'earthquake', 'fire', 'flood']);
  });

  it('provides non-empty Do now, Never do, After lists and NDMA sources', () => {
    for (const guide of DISASTER_GUIDES) {
      expect(guide.doNow.length).toBeGreaterThanOrEqual(3);
      expect(guide.neverDo.length).toBeGreaterThanOrEqual(3);
      expect(guide.after.length).toBeGreaterThanOrEqual(3);
      expect(guide.sourceName).toContain('NDMA');
      expect(guide.sourceUrl).toMatch(/^https:\/\/ndma\.gov\.in/);
    }
  });
});

describe('parseExpiryDate', () => {
  it('parses valid YYYY-MM-DD dates at 09:00 local time', () => {
    const parsed = parseExpiryDate('2027-06-15');
    expect(parsed).not.toBeNull();
    expect(parsed?.getFullYear()).toBe(2027);
    expect(parsed?.getMonth()).toBe(5);
    expect(parsed?.getDate()).toBe(15);
    expect(parsed?.getHours()).toBe(9);
  });

  it('rejects invalid formats and impossible calendar dates', () => {
    expect(parseExpiryDate('15-06-2027')).toBeNull();
    expect(parseExpiryDate('2027-02-30')).toBeNull();
    expect(parseExpiryDate('not-a-date')).toBeNull();
    expect(parseExpiryDate('')).toBeNull();
  });
});
