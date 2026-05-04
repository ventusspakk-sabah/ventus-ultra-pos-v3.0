import { describe, expect, it } from 'vitest';
import { buildReceiptVoucher, buildShiftVoucher } from './salesAudit';

describe('salesAudit', () => {
  it('builds a receipt voucher from a finalized paid order', () => {
    const voucher = buildReceiptVoucher({
      finalizedOrder: {
        id: 'ORD-1',
        customerName: 'Bella',
        grandTotal: 128.5
      } as any,
      currentUserName: 'Cashier A',
      voucherCount: 0,
      now: '2026-05-04T10:00:00.000Z'
    });

    expect(voucher.type).toBe('REC');
    expect(voucher.number).toBe('REC-20260504-001');
    expect(voucher.amount).toBe(128.5);
    expect(voucher.note).toContain('Bella');
    expect(voucher.operator).toBe('Cashier A');
  });

  it('builds a shift voucher with operator and remark context', () => {
    const voucher = buildShiftVoucher({
      shiftId: 'SHIFT-1',
      operator: 'Manager A',
      actualCash: 350,
      voucherCount: 4,
      remark: 'Closing verified',
      now: '2026-05-04T12:00:00.000Z'
    });

    expect(voucher.type).toBe('SHF');
    expect(voucher.number).toBe('SHF-20260504-005');
    expect(voucher.amount).toBe(350);
    expect(voucher.note).toContain('Manager A');
    expect(voucher.note).toContain('Closing verified');
  });
});
