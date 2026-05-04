import { describe, expect, it } from 'vitest';
import { buildOwnerBusinessHome } from './ownerBusinessHome';

describe('ownerBusinessHome', () => {
  it('builds cross-store summary totals', () => {
    const home = buildOwnerBusinessHome(
      [
        { id: 'STORE-001', name: 'KL' },
        { id: 'STORE-002', name: 'PJ' }
      ],
      [
        { id: 'A1', store_id: 'STORE-001' },
        { id: 'A2', store_id: 'STORE-002' }
      ],
      [
        { id: 'O1', store_id: 'STORE-001', status: 'completed', grandTotal: 100 },
        { id: 'O2', store_id: 'STORE-002', status: 'completed', grandTotal: 200 },
        { id: 'O3', store_id: 'STORE-001', status: 'in_progress', grandTotal: 50 }
      ],
      [],
      [],
      []
    );

    expect(home.summary.totalRevenue).toBe(300);
    expect(home.summary.totalAppointments).toBe(2);
    expect(home.summary.completedOrders).toBe(2);
    expect(home.summary.inProgressServices).toBe(1);
  });

  it('ranks stores by completed revenue', () => {
    const home = buildOwnerBusinessHome(
      [
        { id: 'STORE-001', name: 'KL' },
        { id: 'STORE-002', name: 'PJ' }
      ],
      [],
      [
        { id: 'O1', store_id: 'STORE-001', status: 'completed', grandTotal: 100 },
        { id: 'O2', store_id: 'STORE-002', status: 'completed', grandTotal: 250 }
      ],
      [],
      [],
      []
    );

    expect(home.storeRankings.map((row: any) => row.storeId)).toEqual(['STORE-002', 'STORE-001']);
  });

  it('aggregates store risks and health state', () => {
    const home = buildOwnerBusinessHome(
      [{ id: 'STORE-001', name: 'KL' }],
      [
        { id: 'A1', store_id: 'STORE-001', assignedStaffId: null },
        { id: 'A2', store_id: 'STORE-001', assignedStaffId: 'S1', conflicts: [{ id: 'C1' }] }
      ],
      [],
      [{ id: 'R1', store_id: 'STORE-001', status: 'VACANT' }],
      [],
      [{ id: 'I1', store_id: 'STORE-001', stock: 1, alertLevel: 3 }]
    );

    expect(home.storeRisks[0].unassignedAppointments).toBe(1);
    expect(home.storeRisks[0].conflictedAppointments).toBe(1);
    expect(home.storeRisks[0].lowStockItems).toBe(1);
    expect(home.storeHealth[0].health).toBe('擁擠');
  });

  it('keeps stores with no orders in rankings and risk output', () => {
    const home = buildOwnerBusinessHome(
      [
        { id: 'STORE-001', name: 'KL' },
        { id: 'STORE-002', name: 'PJ' }
      ],
      [],
      [],
      [],
      [],
      []
    );

    expect(home.storeRankings).toHaveLength(2);
    expect(home.storeHealth).toHaveLength(2);
  });

  it('marks store health as 注意 when only low vacancy exists', () => {
    const home = buildOwnerBusinessHome(
      [{ id: 'STORE-001', name: 'KL' }],
      [],
      [],
      [
        { id: 'R1', store_id: 'STORE-001', status: 'OCCUPIED' }
      ],
      [],
      []
    );

    expect(home.storeHealth[0].health).toBe('注意');
  });

  it('returns a total risk count for quick owner summary cards', () => {
    const home = buildOwnerBusinessHome(
      [{ id: 'STORE-001', name: 'KL' }],
      [{ id: 'A1', store_id: 'STORE-001', assignedStaffId: null, status: 'CONFIRMED' }],
      [],
      [{ id: 'R1', store_id: 'STORE-001', status: 'OCCUPIED' }],
      [],
      [{ id: 'I1', store_id: 'STORE-001', stock: 1, alertLevel: 3 }]
    );

    expect(home.summary.totalRiskCount).toBeGreaterThan(0);
  });
});
