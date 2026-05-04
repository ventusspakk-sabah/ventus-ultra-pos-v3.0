import { describe, expect, it } from 'vitest';

import { validateHeadcount } from './validateHeadcount';

describe('validateHeadcount', () => {
  it('當服務 qty=2 但 pax 總數=1 時應回傳不通過', () => {
    const cart = [
      { id: '1', type: 'service', qty: 2, paxM: 1, paxF: 0, isHeadcount: true }
    ];
    const r = validateHeadcount(cart);
    expect(r.ok).toBe(false);
    expect(r.required).toBe(2);
    expect(r.actual).toBe(1);
  });

  it('當服務 qty=2 且 pax 總數=2 時應回傳通過', () => {
    const cart = [
      { id: '1', type: 'service', qty: 2, paxM: 1, paxF: 1, isHeadcount: true }
    ];
    const r = validateHeadcount(cart);
    expect(r.ok).toBe(true);
    expect(r.required).toBe(2);
    expect(r.actual).toBe(2);
  });
});
