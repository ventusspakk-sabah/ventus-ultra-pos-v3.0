import { describe, expect, it } from 'vitest';
import { buildStoreDailyScheduleSummary } from './scheduleSummary';

describe('scheduleSummary', () => {
  it('builds store-scoped daily summary by staff', () => {
    const staff = [
      { id: 'S1', name: 'Amy', store_id: 'STORE-001', dutyStatus: 'ON_DUTY' },
      { id: 'S2', name: 'Ben', store_id: 'STORE-002', dutyStatus: 'ON_DUTY' }
    ];
    const appointments = [
      { id: 'A1', assignedStaffId: 'S1', store_id: 'STORE-001' }
    ];
    const orders = [
      { id: 'O1', assignedStaff: [{ staffId: 'S1' }], store_id: 'STORE-001', status: 'in_progress' }
    ];
    const rooms = [
      { id: 'R1', name: 'Room 01', currentOrderId: 'O1', store_id: 'STORE-001' }
    ];

    const summary = buildStoreDailyScheduleSummary(staff, appointments, orders, rooms, { id: 'STORE-001' });
    expect(summary).toHaveLength(1);
    expect(summary[0].staffName).toBe('Amy');
    expect(summary[0].appointmentCount).toBe(1);
    expect(summary[0].inProgressCount).toBe(1);
    expect(summary[0].assignedRoom).toBe('Room 01');
  });

  it('shows BREAK duty status in manager schedule summary', () => {
    const summary = buildStoreDailyScheduleSummary(
      [{ id: 'S1', name: 'Amy', store_id: 'STORE-001', dutyStatus: 'BREAK' }],
      [],
      [],
      [],
      { id: 'STORE-001' }
    );

    expect(summary[0].dutyStatus).toBe('BREAK');
  });
});
