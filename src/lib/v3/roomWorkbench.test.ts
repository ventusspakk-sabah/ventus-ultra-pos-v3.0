import { describe, expect, it } from 'vitest';
import { buildRoomWorkbench } from './roomWorkbench';

describe('roomWorkbench', () => {
  it('builds waiting, dispatch and therapist summaries from room board data', () => {
    const result = buildRoomWorkbench({
      roomBoard: {
        overview: {
          vacant: 3,
          occupied: 4,
          cleaning: 1,
          pending: 2
        },
        pendingOrders: [
          { id: 'O1', customerName: 'Amy', pax: { m: 1, f: 1 } },
          { id: 'O2', customerName: 'Bella', pax: { m: 0, f: 2 } }
        ],
        rooms: [
          { id: 'R1', status: 'VACANT', name: 'A1' },
          { id: 'R2', status: 'OCCUPIED', name: 'A2' },
          { id: 'R3', status: 'CLEANING', name: 'A3' }
        ]
      },
      staff: [
        { id: 'S1', name: 'Andy', dutyStatus: 'ON_DUTY' },
        { id: 'S2', name: 'Bella', dutyStatus: 'BREAK' },
        { id: 'S3', name: 'Cindy', dutyStatus: 'OFF_DUTY' }
      ]
    } as any);

    expect(result.waitingCount).toBe(2);
    expect(result.dispatchableRooms).toHaveLength(1);
    expect(result.cleaningRooms).toHaveLength(1);
    expect(result.staffSummary.onDuty).toBe(1);
    expect(result.staffSummary.break).toBe(1);
    expect(result.staffSummary.offDuty).toBe(1);
  });
});
