import { getDefaultDutyStatus } from './dutyStatus';

type StoreRef = { id?: string } | null | undefined;

export function buildStoreDailyScheduleSummary(
  staff: any[],
  appointments: any[],
  orders: any[],
  rooms: any[],
  currentStore: StoreRef
) {
  const storeStaff = staff.filter((member: any) => !currentStore?.id || member.store_id === currentStore.id);

  return storeStaff.map((member: any) => {
    const appointmentCount = appointments.filter(
      (appointment: any) => appointment.store_id === currentStore?.id && appointment.assignedStaffId === member.id
    ).length;

    const inProgressOrders = orders.filter(
      (order: any) =>
        order.store_id === currentStore?.id &&
        order.status === 'in_progress' &&
        (order.assignedStaff || []).some((assigned: any) => assigned.staffId === member.id)
    );

    const activeOrderId = inProgressOrders[0]?.id;
    const assignedRoom =
      rooms.find((room: any) => room.store_id === currentStore?.id && room.currentOrderId === activeOrderId)?.name ||
      null;

    return {
      staffId: member.id,
      staffName: member.name,
      dutyStatus: getDefaultDutyStatus(member.dutyStatus),
      appointmentCount,
      inProgressCount: inProgressOrders.length,
      pendingCount: 0,
      assignedRoom
    };
  });
}
