import { describe, expect, it } from 'vitest';
import { buildLegacyAppStateFromPos, normalizeRoomStatusValue } from './runtimeStateBridge';

describe('runtimeStateBridge', () => {
  it('normalizes legacy and new room statuses into uppercase runtime values', () => {
    expect(normalizeRoomStatusValue('available')).toBe('VACANT');
    expect(normalizeRoomStatusValue('occupied')).toBe('OCCUPIED');
    expect(normalizeRoomStatusValue('cleaning')).toBe('CLEANING');
    expect(normalizeRoomStatusValue('VACANT')).toBe('VACANT');
  });

  it('keeps fixed commission semantics for lowercase and uppercase legacy service rows', () => {
    const state = buildLegacyAppStateFromPos({
      items: [
        { id: 'I1', name: 'Body Scrub', price: 58, commissionType: 'fixed', commissionValue: 20 },
        { id: 'I2', name: 'Massage', price: 88, commissionType: 'FIXED', commissionValue: 25 },
        { id: 'I3', name: 'Foot', price: 68, commissionType: 'PERCENT', commissionValue: 30 }
      ]
    } as any);

    expect(state.services[0]?.commission_rule_type).toBe('fixed');
    expect(state.services[1]?.commission_rule_type).toBe('fixed');
    expect(state.services[2]?.commission_rule_type).toBe('percentage');
  });

  it('builds a legacy app state snapshot from PosContext-shaped data', () => {
    const state = buildLegacyAppStateFromPos({
      currentUser: { id: 'U1', name: 'Cashier' },
      currentStore: { id: 'STORE-1', name: 'Main' },
      items: [{ id: 'I1', name: 'Massage', price: 88, cat: '按摩', requiredSkills: ['按摩'], isHeadcount: true }],
      staff: [{ id: 'S1', name: 'Amy', gender: 'F', phone: '1', skills: ['按摩'], status: 'ONLINE', sortOrder: 1 }],
      rooms: [{ id: 'R1', name: 'Room 1', status: 'available' }],
      customers: [{ id: 'C1', name: 'Bella', phone: '2', points: 0, balance: 0, tier: 'Gold', total_spent: 0, created_at: '2026-01-01', type: 'Regular' }],
      vouchers: [{ id: 'V1' }],
      orderHistory: [{
        id: 'O1',
        orderNumber: 'TX-100001',
        items: [{ id: 'I1', qty: 1, price: 88 }],
        subtotal: 88,
        tax: 5.28,
        grandTotal: 93.28,
        status: 'paid',
        timestamp: '2026-01-01T10:00:00.000Z',
        customerName: 'Bella',
        customerId: 'C1',
        completedAt: '2026-01-01T10:30:00.000Z',
        payment: {
          total: 93.28,
          paid: 100,
          balance: 0,
          lines: [{ method: 'CASH', amt: 93.28 }]
        }
      }],
      currentShift: {
        id: 'SHIFT-OPEN',
        startTime: '2026-01-01T09:00:00.000Z',
        initialCash: 200,
        cashSales: 93.28,
        totalSales: 93.28,
        status: 'OPEN',
        operator: 'Cashier'
      },
      taxRate: 0.06
    } as any);

    expect(state.services[0]?.name).toBe('Massage');
    expect(state.technicians[0]?.name).toBe('Amy');
    expect(state.rooms[0]?.status).toBe('VACANT');
    expect(state.settings.sstRate).toBe(0.06);
    expect(state.orders).toHaveLength(1);
    expect(state.orders[0]?.order_no).toBe('TX-100001');
    expect(state.orders[0]?.customer_name).toBe('Bella');
    expect(state.orders[0]?.final_amount).toBe(93.28);
    expect(state.orders[0]?.payment_methods).toEqual([{ method: 'CASH', amount: 93.28 }]);
    expect(state.orders[0]?.payment_status).toBe('paid');
    expect(state.shift?.cashier_name).toBe('Cashier');
    expect(state.shift?.opening_cash).toBe(200);
    expect(state.shift?.status).toBe('open');
  });
});
