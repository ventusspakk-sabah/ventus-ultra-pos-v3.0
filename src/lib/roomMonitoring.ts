import { ensureRoomLayoutDefaults } from './roomLayout';

type StoreRef = { id?: string } | null | undefined;

export function buildRoomMonitoringBoard(
  rooms: any[],
  orders: any[],
  currentStore: StoreRef
) {
  const scopedRooms = rooms.filter((room: any) => !currentStore?.id || room.store_id === currentStore.id);
  const scopedOrders = orders.filter((order: any) => !currentStore?.id || order.store_id === currentStore.id);
  const waitingQueue = scopedOrders.filter((order: any) => order.status === 'pending_room');
  const roomRows = scopedRooms.map((room: any) => {
    const normalized = ensureRoomLayoutDefaults(room);
    return {
      ...normalized,
      canTakeNextOrder: normalized.status === 'VACANT'
    };
  });
  const dispatchableRooms = roomRows.filter((room: any) => room.canTakeNextOrder);

  return {
    overview: {
      vacant: scopedRooms.filter((room: any) => room.status === 'VACANT').length,
      occupied: scopedRooms.filter((room: any) => room.status === 'OCCUPIED').length,
      cleaning: scopedRooms.filter((room: any) => room.status === 'CLEANING').length,
      pending: waitingQueue.length
    },
    waitingQueue,
    roomRows,
    dispatchableRooms
  };
}
