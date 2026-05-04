import { describe, expect, it } from 'vitest';
import { buildCustomerWorkbench } from './customerWorkbench';

describe('customerWorkbench', () => {
  it('builds crm summary, wallet totals and recent members', () => {
    const now = Date.now();
    const result = buildCustomerWorkbench({
      customers: [
        { id: 'C1', name: 'Amy', type: 'VIP', balance: 120, created_at: new Date(now).toISOString() },
        { id: 'C2', name: 'Bella', level: 'gold', balance: 80, created_at: new Date(now - 5 * 24 * 3600 * 1000).toISOString() },
        { id: 'C3', name: 'Cara', balance: 20, created_at: new Date(now - 60 * 24 * 3600 * 1000).toISOString() }
      ],
      orderHistory: [{ customerId: 'C1', grandTotal: 88 }, { customerId: 'C2', grandTotal: 128 }]
    } as any);

    expect(result.totalCustomers).toBe(3);
    expect(result.vipCustomers).toBe(2);
    expect(result.recentCustomers).toBe(2);
    expect(result.walletTotal).toBe(220);
    expect(result.topCustomers[0]?.name).toBe('Bella');
  });
});
