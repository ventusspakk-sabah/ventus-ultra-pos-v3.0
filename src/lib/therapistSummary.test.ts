import { describe, expect, it } from 'vitest';
import { buildTherapistSummary } from './therapistSummary';

describe('therapistSummary', () => {
  it('應只統計當前技師今日被指派的訂單與金額', () => {
    const today = new Date().toISOString();
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const orders = [
      {
        id: 'O1',
        timestamp: today,
        grandTotal: 120,
        status: 'paid',
        items: [{ assignedStaff: [{ staffId: 'EMP-T1' }] }]
      },
      {
        id: 'O2',
        timestamp: today,
        grandTotal: 80,
        status: 'paid',
        items: [{ assignedStaff: [{ staffId: 'EMP-T2' }] }]
      },
      {
        id: 'O3',
        timestamp: yesterday,
        grandTotal: 90,
        status: 'paid',
        items: [{ assignedStaff: [{ staffId: 'EMP-T1' }] }]
      }
    ];

    const summary = buildTherapistSummary(orders as any[], { id: 'EMP-T1' } as any, 55);
    expect(summary.todayOrders).toBe(1);
    expect(summary.todaySales).toBe(120);
    expect(summary.pendingCommission).toBe(55);
  });

  it('應忽略已作廢訂單', () => {
    const today = new Date().toISOString();
    const orders = [
      {
        id: 'O1',
        timestamp: today,
        grandTotal: 120,
        status: 'voided',
        items: [{ assignedStaff: [{ staffId: 'EMP-T1' }] }]
      }
    ];

    const summary = buildTherapistSummary(orders as any[], { id: 'EMP-T1' } as any, 0);
    expect(summary.todayOrders).toBe(0);
    expect(summary.todaySales).toBe(0);
  });

  it('提供今日摘要欄位供員工卡片顯示', () => {
    const today = new Date().toISOString();
    const orders = [
      {
        id: 'O1',
        timestamp: today,
        grandTotal: 120,
        status: 'paid',
        items: [{ assignedStaff: [{ staffId: 'EMP-T1' }] }]
      }
    ];

    const summary = buildTherapistSummary(orders as any[], { id: 'EMP-T1' } as any, 55);
    expect(summary.todayOrders).toBe(1);
    expect(summary.todaySales).toBe(120);
  });
});
