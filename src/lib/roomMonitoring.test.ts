import { describe, expect, it } from 'vitest';
import { buildRoomMonitoringBoard } from './roomMonitoring';

describe('roomMonitoring', () => {
  it('builds room overview counts for current store', () => {
    const board = buildRoomMonitoringBoard(
      [
        { id: 'R1', status: 'VACANT', store_id: 'STORE-001' },
        { id: 'R2', status: 'OCCUPIED', store_id: 'STORE-001' },
        { id: 'R3', status: 'CLEANING', store_id: 'STORE-001' },
        { id: 'R4', status: 'VACANT', store_id: 'STORE-002' }
      ],
      [],
      { id: 'STORE-001' }
    );

    expect(board.overview.vacant).toBe(1);
    expect(board.overview.occupied).toBe(1);
    expect(board.overview.cleaning).toBe(1);
  });

  it('lists pending_room orders as waiting queue for current store', () => {
    const board = buildRoomMonitoringBoard(
      [],
      [
        { id: 'O1', customerName: 'Alice', status: 'pending_room', store_id: 'STORE-001' },
        { id: 'O2', customerName: 'Bella', status: 'completed', store_id: 'STORE-001' },
        { id: 'O3', customerName: 'Cara', status: 'pending_room', store_id: 'STORE-002' }
      ],
      { id: 'STORE-001' }
    );

    expect(board.waitingQueue.map((row: any) => row.id)).toEqual(['O1']);
    expect(board.overview.pending).toBe(1);
  });

  it('marks only VACANT rooms as dispatchable candidates', () => {
    const board = buildRoomMonitoringBoard(
      [
        { id: 'R1', name: 'Room 01', status: 'VACANT', store_id: 'STORE-001' },
        { id: 'R2', name: 'Room 02', status: 'OCCUPIED', store_id: 'STORE-001' },
        { id: 'R3', name: 'Room 03', status: 'CLEANING', store_id: 'STORE-001' }
      ],
      [],
      { id: 'STORE-001' }
    );

    expect(board.dispatchableRooms.map((row: any) => row.id)).toEqual(['R1']);
    expect(board.roomRows.find((row: any) => row.id === 'R1')?.canTakeNextOrder).toBe(true);
    expect(board.roomRows.find((row: any) => row.id === 'R2')?.canTakeNextOrder).toBe(false);
  });

  it('keeps other-store pending_room orders out of waiting queue', () => {
    const board = buildRoomMonitoringBoard(
      [],
      [{ id: 'O1', status: 'pending_room', store_id: 'STORE-002' }],
      { id: 'STORE-001' }
    );

    expect(board.waitingQueue).toHaveLength(0);
  });

  it('includes pending count in overview when waiting queue exists', () => {
    const board = buildRoomMonitoringBoard(
      [{ id: 'R1', status: 'VACANT', store_id: 'STORE-001' }],
      [{ id: 'O1', status: 'pending_room', store_id: 'STORE-001' }],
      { id: 'STORE-001' }
    );

    expect(board.overview.pending).toBe(1);
  });

  it('keeps category and capacity metadata on room rows', () => {
    const board = buildRoomMonitoringBoard(
      [
        {
          id: 'R1',
          name: 'VIP 01',
          status: 'VACANT',
          store_id: 'STORE-001',
          category: 'VIP 房',
          capacity: 2,
          color: 'amber',
          shape: 'rounded'
        }
      ],
      [],
      { id: 'STORE-001' }
    );

    expect(board.roomRows[0].category).toBe('VIP 房');
    expect(board.roomRows[0].capacity).toBe(2);
    expect(board.roomRows[0].color).toBe('amber');
    expect(board.roomRows[0].shape).toBe('rounded');
  });
});
