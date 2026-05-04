import { describe, expect, it } from 'vitest';
import { buildPosWorkbench } from './posWorkbench';

describe('posWorkbench', () => {
  it('builds totals, guest summary and CTA states for a balanced cart', () => {
    const result = buildPosWorkbench({
      cart: [
        { id: 'S1', qty: 2, price: 50, type: 'service' },
        { id: 'P1', qty: 1, price: 30, type: 'product' }
      ],
      paxM: 1,
      paxF: 1,
      totalWithTax: 137.8,
      isShiftOpen: true,
      selectedCustomer: { name: 'Bella' }
    } as any);

    expect(result.itemCount).toBe(3);
    expect(result.serviceQty).toBe(2);
    expect(result.guestCount).toBe(2);
    expect(result.customerName).toBe('Bella');
    expect(result.canOrder).toBe(true);
    expect(result.canCheckout).toBe(true);
  });

  it('blocks order and checkout when shift is closed or headcount mismatches', () => {
    const result = buildPosWorkbench({
      cart: [{ id: 'S1', qty: 2, price: 50, type: 'service' }],
      paxM: 1,
      paxF: 0,
      totalWithTax: 100,
      isShiftOpen: false
    } as any);

    expect(result.guestCount).toBe(1);
    expect(result.isHeadcountBalanced).toBe(false);
    expect(result.canOrder).toBe(false);
    expect(result.canCheckout).toBe(false);
    expect(result.blockReason).toContain('人頭');
  });
});
