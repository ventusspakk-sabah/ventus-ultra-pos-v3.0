import { describe, expect, it } from 'vitest';
import { getTherapistAssignedRoom, getTherapistServiceQueue } from './therapistWorkspace';

describe('therapistWorkspace', () => {
  it('應找出技師目前被分配的房間', () => {
    const rooms = [
      { id: 'R1', name: 'Room 01', status: 'VACANT', currentOrderId: null },
      { id: 'R2', name: 'Room 02', status: 'OCCUPIED', currentOrderId: 'O1' }
    ];
    const orders = [
      {
        id: 'O1',
        status: 'assigned',
        items: [{ assignedStaff: [{ staffId: 'EMP-T1', name: 'Therapist A' }] }]
      }
    ];

    const room = getTherapistAssignedRoom(rooms as any[], orders as any[], { id: 'EMP-T1' } as any);
    expect(room?.id).toBe('R2');
  });

  it('應建立只屬於該技師的服務隊列，優先顯示待處理與進行中', () => {
    const orders = [
      {
        id: 'O1',
        status: 'in_progress',
        timestamp: new Date('2026-01-01T10:00:00Z').toISOString(),
        items: [{ name: 'Thai', assignedStaff: [{ staffId: 'EMP-T1', name: 'Therapist A' }] }]
      },
      {
        id: 'O2',
        status: 'pending_room',
        timestamp: new Date('2026-01-01T11:00:00Z').toISOString(),
        items: [{ name: 'Foot', assignedStaff: [{ staffId: 'EMP-T1', name: 'Therapist A' }] }]
      },
      {
        id: 'O3',
        status: 'in_progress',
        timestamp: new Date('2026-01-01T09:00:00Z').toISOString(),
        items: [{ name: 'Other', assignedStaff: [{ staffId: 'EMP-T2', name: 'Therapist B' }] }]
      }
    ];

    const queue = getTherapistServiceQueue(orders as any[], { id: 'EMP-T1' } as any);
    expect(queue.map((x: any) => x.id)).toEqual(['O2', 'O1']);
  });

  it('技師隊列第一筆應可作為當前待處理摘要', () => {
    const orders = [
      {
        id: 'O2',
        status: 'pending_room',
        timestamp: new Date('2026-01-01T11:00:00Z').toISOString(),
        items: [{ name: 'Foot', assignedStaff: [{ staffId: 'EMP-T1', name: 'Therapist A' }] }]
      }
    ];

    const queue = getTherapistServiceQueue(orders as any[], { id: 'EMP-T1' } as any);
    expect(queue[0]?.status).toBe('pending_room');
  });
});
