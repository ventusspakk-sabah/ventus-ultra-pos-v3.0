import { describe, expect, it } from 'vitest';
import { mergeCommissionSummary, normalizeCustomerRow, normalizeShiftRow, normalizeWithdrawalVoucher } from './posMappers';

describe('posMappers', () => {
  it('normalizeCustomerRow 應把 API 欄位轉成前端欄位', () => {
    const row = normalizeCustomerRow({
      id: 'C1',
      name: 'Alice',
      phone: '0123',
      is_agent: 1,
      wallet_balance: 30,
      points_balance: 8
    });
    expect(row.type).toBe('Agent');
    expect(row.balance).toBe(30);
    expect(row.points).toBe(8);
  });

  it('mergeCommissionSummary 應把餘額合併到 staff / customers', () => {
    const result = mergeCommissionSummary(
      [{ id: 'S1', name: 'Andy' }],
      [{ id: 'C1', name: 'Agent A', type: 'Agent' }],
      [
        { user_id: 'S1', user_type: 'staff', balance: 12 },
        { user_id: 'C1', user_type: 'agent', balance: 20 }
      ]
    );
    expect(result.staff[0].balance).toBe(12);
    expect(result.customers[0].pending_commission).toBe(20);
  });

  it('normalizeWithdrawalVoucher 應把 API 提現單轉為前端 voucher 形狀', () => {
    const v = normalizeWithdrawalVoucher({
      id: 'W1',
      user_id: 'S1',
      user_type: 'staff',
      amount: 15,
      status: 'pending',
      request_time: 1000
    });
    expect(v.type).toBe('WTH');
    expect(v.recipientType).toBe('therapist');
    expect(v.status).toBe('PENDING');
  });

  it('normalizeShiftRow 應把 API 班次欄位轉成前端欄位', () => {
    const s = normalizeShiftRow({
      id: 'S1',
      opened_cash: 100,
      opening_time: 1234,
      expectedCash: 160,
      status: 'open',
      opened_by: 'U1'
    });
    expect(s.initialCash).toBe(100);
    expect(s.expectedCash).toBe(160);
    expect(s.status).toBe('OPEN');
  });
});
