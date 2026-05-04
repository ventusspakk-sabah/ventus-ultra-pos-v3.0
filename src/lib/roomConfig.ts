export function createRoomForStore(storeId: string, name: string) {
  return {
    id: `ROOM-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    name,
    status: 'VACANT',
    timer: null,
    store_id: storeId
  };
}

export function createDefaultRoomsForStore(storeId: string) {
  return ['Room 01', 'Room 02', 'Room 03', 'Room 04'].map((name) => createRoomForStore(storeId, name));
}

