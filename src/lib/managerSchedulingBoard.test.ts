import { describe, expect, it } from 'vitest';
import { buildManagerSchedulingBoard } from './managerSchedulingBoard';

describe('managerSchedulingBoard', () => {
  it('builds staffing overview counts for current store', () => {
    const board = buildManagerSchedulingBoard(
      [
        { id: 'S1', name: 'Amy', store_id: 'STORE-001', dutyStatus: 'ON_DUTY' },
        { id: 'S2', name: 'Ben', store_id: 'STORE-001', dutyStatus: 'BREAK' },
        { id: 'S3', name: 'Cara', store_id: 'STORE-002', dutyStatus: 'OFF_DUTY' }
      ],
      [],
      [],
      [],
      { id: 'STORE-001' }
    );

    expect(board.overview.onDutyCount).toBe(1);
    expect(board.overview.breakCount).toBe(1);
    expect(board.overview.offDutyCount).toBe(0);
  });

  it('lists unresolved appointments when therapist is missing or conflicted', () => {
    const board = buildManagerSchedulingBoard(
      [{ id: 'S1', name: 'Amy', store_id: 'STORE-001', dutyStatus: 'ON_DUTY' }],
      [
        { id: 'A1', name: 'Alice', date: '2026-05-02', time: '10:00', store_id: 'STORE-001', assignedStaffId: null },
        { id: 'A2', name: 'Bella', date: '2026-05-02', time: '10:30', store_id: 'STORE-001', assignedStaffId: 'S1', assignedStaffName: 'Amy' }
      ],
      [
        { id: 'O1', timestamp: '2026-05-02T10:15:00.000Z', store_id: 'STORE-001', status: 'in_progress', assignedStaff: [{ staffId: 'S1' }] }
      ],
      [],
      { id: 'STORE-001' }
    );

    expect(board.unresolvedAppointments.map((row: any) => row.id)).toEqual(['A1', 'A2']);
  });

  it('marks therapist as available for next assignment when on duty and not overloaded', () => {
    const board = buildManagerSchedulingBoard(
      [{ id: 'S1', name: 'Amy', store_id: 'STORE-001', dutyStatus: 'ON_DUTY' }],
      [],
      [],
      [],
      { id: 'STORE-001' }
    );

    expect(board.workloadRows[0].canTakeNextBooking).toBe(true);
  });

  it('does not include other-store unresolved appointments', () => {
    const board = buildManagerSchedulingBoard(
      [{ id: 'S1', name: 'Amy', store_id: 'STORE-001', dutyStatus: 'ON_DUTY' }],
      [
        { id: 'A1', name: 'Alice', date: '2026-05-02', time: '10:00', store_id: 'STORE-001', assignedStaffId: null },
        { id: 'A2', name: 'Bella', date: '2026-05-02', time: '11:00', store_id: 'STORE-002', assignedStaffId: null }
      ],
      [],
      [],
      { id: 'STORE-001' }
    );

    expect(board.unresolvedAppointments.map((row: any) => row.id)).toEqual(['A1']);
  });

  it('offers replacement therapists for unresolved appointments', () => {
    const board = buildManagerSchedulingBoard(
      [
        { id: 'S1', name: 'Amy', store_id: 'STORE-001', dutyStatus: 'ON_DUTY' },
        { id: 'S2', name: 'Bella', store_id: 'STORE-001', dutyStatus: 'BREAK' }
      ],
      [{ id: 'A1', name: 'Alice', date: '2026-05-02', time: '10:00', store_id: 'STORE-001', assignedStaffId: null }],
      [],
      [],
      { id: 'STORE-001' }
    );

    expect(board.unresolvedAppointments[0].replacements.map((row: any) => row.id)).toEqual(['S1', 'S2']);
  });
});
