import { describe, expect, it } from 'vitest';
import { canAssignOrderToRoom, canDeleteRoom } from './roomLifecycle';

describe('roomLifecycle', () => {
  it('allows dispatch only when room is VACANT and order is pending_room', () => {
    expect(
      canAssignOrderToRoom(
        { id: 'R1', status: 'VACANT' },
        { id: 'O1', status: 'pending_room' } as any
      )
    ).toEqual({ ok: true });

    expect(
      canAssignOrderToRoom(
        { id: 'R1', status: 'OCCUPIED' },
        { id: 'O1', status: 'pending_room' } as any
      )
    ).toEqual({ ok: false, reason: '所選房間目前不可派單' });

    expect(
      canAssignOrderToRoom(
        { id: 'R1', status: 'VACANT' },
        { id: 'O1', status: 'completed' } as any
      )
    ).toEqual({ ok: false, reason: '只有候位單可以派房' });
  });

  it('blocks deleting a room that is occupied or still bound to an order', () => {
    expect(canDeleteRoom({ id: 'R1', status: 'VACANT', currentOrderId: null } as any)).toEqual({ ok: true });
    expect(canDeleteRoom({ id: 'R2', status: 'OCCUPIED', currentOrderId: 'O1' } as any)).toEqual({
      ok: false,
      reason: '房間仍在使用中，不能刪除'
    });
    expect(canDeleteRoom({ id: 'R3', status: 'CLEANING', currentOrderId: 'O2' } as any)).toEqual({
      ok: false,
      reason: '房間仍綁定訂單，不能刪除'
    });
  });
});
