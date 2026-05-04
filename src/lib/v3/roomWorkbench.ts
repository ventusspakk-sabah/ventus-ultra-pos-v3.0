export function buildRoomWorkbench(snapshot: any) {
  const overview = snapshot.roomBoard?.overview || {};
  const pendingOrders = snapshot.roomBoard?.pendingOrders || [];
  const rooms = snapshot.roomBoard?.rooms || [];
  const staff = snapshot.staff || [];

  return {
    overview: {
      vacant: Number(overview.vacant || 0),
      occupied: Number(overview.occupied || 0),
      cleaning: Number(overview.cleaning || 0),
      pending: Number(overview.pending || 0)
    },
    waitingCount: pendingOrders.length,
    pendingOrders,
    dispatchableRooms: rooms.filter((room: any) => room.status === 'VACANT'),
    cleaningRooms: rooms.filter((room: any) => room.status === 'CLEANING'),
    staffSummary: {
      onDuty: staff.filter((row: any) => row.dutyStatus === 'ON_DUTY').length,
      break: staff.filter((row: any) => row.dutyStatus === 'BREAK').length,
      offDuty: staff.filter((row: any) => row.dutyStatus === 'OFF_DUTY').length
    }
  };
}
