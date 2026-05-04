import { describe, expect, it } from 'vitest';
import { buildStoreKpiHome } from './storeKpiHome';

describe('storeKpiHome', () => {
  it('builds today summary for current store only', () => {
    const home = buildStoreKpiHome(
      [{ id: 'A1', store_id: 'STORE-001' }, { id: 'A2', store_id: 'STORE-002' }],
      [
        { id: 'O1', store_id: 'STORE-001', status: 'completed', grandTotal: 120 },
        { id: 'O2', store_id: 'STORE-001', status: 'in_progress', grandTotal: 80 }
      ],
      [],
      [],
      [],
      { id: 'STORE-001' }
    );

    expect(home.summary.todayAppointments).toBe(1);
    expect(home.summary.completedOrders).toBe(1);
    expect(home.summary.inProgressServices).toBe(1);
    expect(home.summary.todayRevenue).toBe(120);
  });

  it('counts room and staff status for current store', () => {
    const home = buildStoreKpiHome(
      [],
      [],
      [
        { id: 'R1', status: 'VACANT', store_id: 'STORE-001' },
        { id: 'R2', status: 'OCCUPIED', store_id: 'STORE-001' },
        { id: 'R3', status: 'CLEANING', store_id: 'STORE-001' }
      ],
      [
        { id: 'S1', dutyStatus: 'ON_DUTY', store_id: 'STORE-001' },
        { id: 'S2', dutyStatus: 'BREAK', store_id: 'STORE-001' },
        { id: 'S3', dutyStatus: 'OFF_DUTY', store_id: 'STORE-001' }
      ],
      [],
      { id: 'STORE-001' }
    );

    expect(home.roomStatus.vacant).toBe(1);
    expect(home.roomStatus.occupied).toBe(1);
    expect(home.roomStatus.cleaning).toBe(1);
    expect(home.staffStatus.onDuty).toBe(1);
    expect(home.staffStatus.break).toBe(1);
    expect(home.staffStatus.offDuty).toBe(1);
  });

  it('surfaces alerts for conflicts, unassigned appointments, and low stock', () => {
    const home = buildStoreKpiHome(
      [
        { id: 'A1', store_id: 'STORE-001', assignedStaffId: null },
        { id: 'A2', store_id: 'STORE-001', assignedStaffId: 'S1', conflicts: [{ id: 'X1' }] }
      ],
      [],
      [],
      [],
      [{ id: 'I1', store_id: 'STORE-001', stock: 2, alertLevel: 3 }],
      { id: 'STORE-001' }
    );

    expect(home.alerts.unassignedAppointments).toBe(1);
    expect(home.alerts.conflictedAppointments).toBe(1);
    expect(home.alerts.lowStockItems).toBe(1);
    expect(home.alerts.noAvailableTherapistAppointments).toBe(1);
    expect(home.health).toBe('擁擠');
  });

  it('keeps other-store appointments out of current store alerts', () => {
    const home = buildStoreKpiHome(
      [{ id: 'A1', store_id: 'STORE-002', assignedStaffId: null }],
      [],
      [],
      [],
      [],
      { id: 'STORE-001' }
    );

    expect(home.alerts.unassignedAppointments).toBe(0);
  });

  it('sets health to 注意 when only low stock exists without conflicts', () => {
    const home = buildStoreKpiHome(
      [],
      [],
      [],
      [],
      [{ id: 'I1', store_id: 'STORE-001', stock: 1, alertLevel: 3 }],
      { id: 'STORE-001' }
    );

    expect(home.health).toBe('注意');
  });

  it('returns a compact alert total for dashboard attention cards', () => {
    const home = buildStoreKpiHome(
      [
        { id: 'A1', store_id: 'STORE-001', assignedStaffId: null },
        { id: 'A2', store_id: 'STORE-001', assignedStaffId: 'S1', conflicts: [{ id: 'X1' }] }
      ],
      [],
      [],
      [],
      [{ id: 'I1', store_id: 'STORE-001', stock: 1, alertLevel: 3 }],
      { id: 'STORE-001' }
    );

    expect(home.alerts.totalAttentionItems).toBeGreaterThan(0);
  });
});
