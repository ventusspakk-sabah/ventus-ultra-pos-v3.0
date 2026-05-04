import { describe, expect, it } from 'vitest';
import { buildSummaryRail } from './summaryRail';

describe('summaryRail', () => {
  it('builds POS summary cards from current transaction context', () => {
    const rail = buildSummaryRail('POS', {
      currentStore: { name: 'Main Branch' },
      currentUser: { name: 'Cashier A' },
      cart: [{ qty: 2, price: 50 }, { qty: 1, price: 30 }],
      selectedCustomer: { name: 'Bella' },
      paxM: 1,
      paxF: 2,
      totalWithTax: 137.8
    } as any);

    expect(rail.title).toBe('當前交易');
    expect(rail.metrics.map((metric) => metric.label)).toEqual(['商品數', '顧客', '人頭', '應付']);
    expect(rail.metrics[3]?.value).toBe('RM 137.80');
  });

  it('builds room summary cards from room board overview', () => {
    const rail = buildSummaryRail('ROOM', {
      roomBoard: {
        overview: {
          vacant: 4,
          occupied: 6,
          cleaning: 2,
          pending: 3
        }
      }
    } as any);

    expect(rail.title).toBe('調度摘要');
    expect(rail.metrics.map((metric) => metric.value)).toEqual(['4', '6', '2', '3']);
  });
});
