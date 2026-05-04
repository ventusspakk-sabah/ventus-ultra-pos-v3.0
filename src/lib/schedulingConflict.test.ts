import { describe, expect, it } from 'vitest';
import {
  findAppointmentConflicts,
  findReplacementTherapists,
  hasTimeOverlap
} from './schedulingConflict';

describe('schedulingConflict', () => {
  it('detects overlap for same-day appointments', () => {
    expect(hasTimeOverlap('2026-05-01', '10:00', 60, '2026-05-01', '10:30', 60)).toBe(true);
    expect(hasTimeOverlap('2026-05-01', '10:00', 60, '2026-05-01', '11:30', 60)).toBe(false);
  });

  it('finds therapist conflicts only inside current store', () => {
    const conflicts = findAppointmentConflicts(
      {
        id: 'A1',
        date: '2026-05-01',
        time: '10:00',
        assignedStaffId: 'S1',
        store_id: 'STORE-001'
      },
      [
        { id: 'A2', date: '2026-05-01', time: '10:30', assignedStaffId: 'S1', store_id: 'STORE-001' },
        { id: 'A3', date: '2026-05-01', time: '10:30', assignedStaffId: 'S1', store_id: 'STORE-002' }
      ],
      []
    );

    expect(conflicts.map((row: any) => row.id)).toEqual(['A2']);
  });

  it('recommends same-store therapists without conflicts and excludes OFF_DUTY', () => {
    const replacements = findReplacementTherapists(
      {
        id: 'A1',
        date: '2026-05-01',
        time: '10:00',
        store_id: 'STORE-001'
      },
      [
        { id: 'S1', name: 'Amy', store_id: 'STORE-001', dutyStatus: 'ON_DUTY' },
        { id: 'S2', name: 'Bella', store_id: 'STORE-001', dutyStatus: 'BREAK' },
        { id: 'S3', name: 'Cara', store_id: 'STORE-001', dutyStatus: 'OFF_DUTY' },
        { id: 'S4', name: 'Dan', store_id: 'STORE-002', dutyStatus: 'ON_DUTY' }
      ],
      [
        { id: 'A2', date: '2026-05-01', time: '10:00', assignedStaffId: 'S1', store_id: 'STORE-001' }
      ],
      []
    );

    expect(replacements.map((row: any) => row.id)).toEqual(['S2']);
  });

  it('treats in-progress orders as therapist conflicts', () => {
    const conflicts = findAppointmentConflicts(
      {
        id: 'A1',
        date: '2026-05-01',
        time: '10:00',
        assignedStaffId: 'S1',
        store_id: 'STORE-001'
      },
      [],
      [
        {
          id: 'O1',
          timestamp: '2026-05-01T10:15:00.000Z',
          assignedStaff: [{ staffId: 'S1' }],
          store_id: 'STORE-001',
          status: 'in_progress'
        }
      ]
    );

    expect(conflicts.map((row: any) => row.id)).toEqual(['O1']);
  });

  it('does not cross-check conflicts between stores', () => {
    const conflicts = findAppointmentConflicts(
      {
        id: 'A1',
        date: '2026-05-01',
        time: '10:00',
        assignedStaffId: 'S1',
        store_id: 'STORE-001'
      },
      [
        { id: 'A2', date: '2026-05-01', time: '10:00', assignedStaffId: 'S1', store_id: 'STORE-002' }
      ],
      []
    );

    expect(conflicts).toHaveLength(0);
  });

  it('allows replacement list to include BREAK therapist but not OFF_DUTY therapist', () => {
    const replacements = findReplacementTherapists(
      { id: 'A1', date: '2026-05-01', time: '12:00', store_id: 'STORE-001' },
      [
        { id: 'S1', name: 'Amy', store_id: 'STORE-001', dutyStatus: 'BREAK' },
        { id: 'S2', name: 'Bella', store_id: 'STORE-001', dutyStatus: 'OFF_DUTY' }
      ],
      [],
      []
    );

    expect(replacements.map((row: any) => row.id)).toEqual(['S1']);
  });
});
