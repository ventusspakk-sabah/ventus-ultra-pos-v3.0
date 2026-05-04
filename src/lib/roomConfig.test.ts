import { describe, expect, it } from 'vitest';
import { createDefaultRoomsForStore, createRoomForStore } from './roomConfig';

describe('roomConfig', () => {
  it('應為新分店建立預設房間並綁定 store_id', () => {
    const rooms = createDefaultRoomsForStore('STORE-002');
    expect(rooms).toHaveLength(4);
    expect(rooms.every((room: any) => room.store_id === 'STORE-002')).toBe(true);
    expect(rooms[0].name).toBe('Room 01');
  });

  it('應可為指定門店建立單一房間', () => {
    const room = createRoomForStore('STORE-001', 'VIP 01');
    expect(room.name).toBe('VIP 01');
    expect(room.store_id).toBe('STORE-001');
    expect(room.status).toBe('VACANT');
  });
});

