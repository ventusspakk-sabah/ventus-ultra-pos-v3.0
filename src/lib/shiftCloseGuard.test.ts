import { describe, expect, it } from 'vitest';
import { getShiftClosePrecheck } from './shiftCloseGuard';

describe('getShiftClosePrecheck', () => {
  it('blocks shift close when pending_room or in_progress orders still exist', () => {
    const result = getShiftClosePrecheck({
      currentShift: {
        id: 'SHIFT-1',
        startTime: '2026-01-01T09:00:00.000Z',
        initialCash: 200,
        cashSales: 88,
        totalSales: 88,
        status: 'OPEN',
        operator: 'Cashier'
      },
      orderHistory: [
        { id: 'O1', status: 'pending_room', customerName: 'Alice' },
        { id: 'O2', status: 'in_progress', customerName: 'Bella' },
        { id: 'O3', status: 'completed', customerName: 'Cara' },
        { id: 'O4', status: 'paid', customerName: 'Dora' }
      ],
      actualCash: 288
    } as any);

    expect(result.canClose).toBe(false);
    expect(result.openOrders).toHaveLength(3);
    expect(result.reasons.join(' | ')).toContain('未完成訂單');
  });

  it('blocks shift close when actual cash does not match expected cash', () => {
    const result = getShiftClosePrecheck({
      currentShift: {
        id: 'SHIFT-1',
        startTime: '2026-01-01T09:00:00.000Z',
        initialCash: 100,
        cashSales: 50,
        totalSales: 80,
        status: 'OPEN',
        operator: 'Cashier'
      },
      orderHistory: [],
      actualCash: 140
    } as any);

    expect(result.canClose).toBe(false);
    expect(result.expectedCash).toBe(150);
    expect(result.cashDiff).toBe(-10);
    expect(result.reasons.join(' | ')).toContain('現金差異');
  });

  it('allows shift close only when no open orders and cash is balanced', () => {
    const result = getShiftClosePrecheck({
      currentShift: {
        id: 'SHIFT-1',
        startTime: '2026-01-01T09:00:00.000Z',
        initialCash: 300,
        cashSales: 120,
        totalSales: 220,
        status: 'OPEN',
        operator: 'Cashier'
      },
      orderHistory: [{ id: 'O1', status: 'paid', customerName: 'Alice' }],
      actualCash: 420
    } as any);

    expect(result.canClose).toBe(true);
    expect(result.reasons).toEqual([]);
    expect(result.expectedCash).toBe(420);
    expect(result.cashDiff).toBe(0);
  });
});
