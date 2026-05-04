import { describe, expect, it } from 'vitest';
import { getShiftCloseGuards } from './shiftLogic';

describe('shift close guards', () => {
  it('有未完成訂單時應阻止關班', () => {
    const result = getShiftCloseGuards({
      openOrders: 2,
      pendingRefunds: 0,
      expectedCash: 100,
      actualCash: 100
    });
    expect(result.canClose).toBe(false);
    expect(result.reasons[0]).toContain('open orders');
  });

  it('有待處理退款或現金差異時應返回原因', () => {
    const result = getShiftCloseGuards({
      openOrders: 0,
      pendingRefunds: 1,
      expectedCash: 100,
      actualCash: 90
    });
    expect(result.canClose).toBe(false);
    expect(result.reasons.join(' | ')).toContain('pending refunds');
    expect(result.cashDiff).toBe(-10);
  });
});

