import { describe, expect, it } from 'vitest';
import { buildReceiptSummary, getReceiptStatusMeta } from './receiptSummary';

describe('receiptSummary', () => {
  it('counts paid revenue separately from unpaid service states', () => {
    const summary = buildReceiptSummary([
      { id: 'O1', status: 'paid', grandTotal: 100 },
      { id: 'O2', status: 'completed', grandTotal: 80 },
      { id: 'O3', status: 'pending_room', grandTotal: 60 },
      { id: 'O4', status: 'in_progress', grandTotal: 40 },
      { id: 'O5', status: 'voided', grandTotal: 120 }
    ] as any);

    expect(summary.total).toBe(5);
    expect(summary.paid).toBe(1);
    expect(summary.unpaid).toBe(3);
    expect(summary.voided).toBe(1);
    expect(summary.revenue).toBe(100);
  });

  it('returns clear UI copy for receipt status badges', () => {
    expect(getReceiptStatusMeta('pending_room').label).toBe('待派房');
    expect(getReceiptStatusMeta('in_progress').label).toBe('服務中');
    expect(getReceiptStatusMeta('completed').label).toBe('待收款');
    expect(getReceiptStatusMeta('paid').label).toBe('已收款');
    expect(getReceiptStatusMeta('voided').label).toBe('已退款');
  });
});
