import { describe, expect, it } from 'vitest';
import { buildHeadcountDisplay } from './headcountDisplay';

describe('buildHeadcountDisplay', () => {
  it('builds a clear matched summary for visible POS cards', () => {
    const result = buildHeadcountDisplay([
      { qty: 2, paxM: 1, paxF: 1, type: 'service' }
    ]);

    expect(result.totalMale).toBe(1);
    expect(result.totalFemale).toBe(1);
    expect(result.totalGuests).toBe(2);
    expect(result.expectedGuests).toBe(2);
    expect(result.status).toBe('matched');
    expect(result.badgeText).toContain('已匹配');
  });

  it('builds a warning summary when visible guest counts are short', () => {
    const result = buildHeadcountDisplay([
      { qty: 3, paxM: 1, paxF: 1, type: 'service' }
    ]);

    expect(result.totalGuests).toBe(2);
    expect(result.expectedGuests).toBe(3);
    expect(result.status).toBe('mismatch');
    expect(result.shortfall).toBe(1);
    expect(result.badgeText).toContain('少 1 位');
  });
});
