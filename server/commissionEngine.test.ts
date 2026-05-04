import { describe, expect, it } from 'vitest';

import { calculateCommissionsFromOrder } from './commissionEngine';

describe('calculateCommissionsFromOrder', () => {
  it('應依 item qty 計算並按 split 分配到技師', () => {
    const order = {
      id: 'ORD-1',
      subtotal: 200,
      items: [
        {
          id: 'svc-1',
          price: 100,
          qty: 2,
          commissionType: 'PERCENT',
          commissionValue: 10, // 10% => base 10 per unit => total 20 for qty=2
          assignedStaff: [
            { staffId: 'S1', split: 70 },
            { staffId: 'S2', split: 30 }
          ]
        }
      ]
    };

    const r = calculateCommissionsFromOrder(order);
    expect(r.staffCommissions.S1).toBeCloseTo(14);
    expect(r.staffCommissions.S2).toBeCloseTo(6);
  });

  it('代理應按整單 subtotal * agentCommissionRate 計算', () => {
    const order = {
      id: 'ORD-2',
      subtotal: 500,
      agentId: 'A-1',
      agentCommissionRate: 0.1,
      items: []
    };

    const r = calculateCommissionsFromOrder(order);
    expect(r.agentCommission).toBeCloseTo(50);
  });
});

