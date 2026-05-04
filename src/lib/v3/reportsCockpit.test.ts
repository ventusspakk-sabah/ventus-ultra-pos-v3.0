import { describe, expect, it } from 'vitest';
import { buildReportsCockpit } from './reportsCockpit';

describe('reportsCockpit', () => {
  it('builds cockpit metrics and alerts from store and owner summaries', () => {
    const result = buildReportsCockpit({
      storeHome: {
        summary: { todayRevenue: 888, todayAppointments: 12, inProgressServices: 4, completedOrders: 7 },
        roomStatus: { vacant: 3, occupied: 5, cleaning: 1 },
        alerts: { totalAttentionItems: 6, conflictedAppointments: 1, unassignedAppointments: 2, lowStockItems: 3 },
        health: '注意'
      },
      ownerHome: {
        summary: { totalRevenue: 2400, totalRiskCount: 5 },
        storeRankings: [{ storeName: 'Main', revenue: 1500 }, { storeName: 'Branch', revenue: 900 }]
      }
    } as any);

    expect(result.heroRevenue).toBe('RM 888.00');
    expect(result.attentionCount).toBe(6);
    expect(result.health).toBe('注意');
    expect(result.topStore?.storeName).toBe('Main');
  });
});
