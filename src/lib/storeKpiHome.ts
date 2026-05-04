import { getDefaultDutyStatus } from './dutyStatus';

type StoreRef = { id?: string } | null | undefined;

export function buildStoreKpiHome(
  appointments: any[],
  orderHistory: any[],
  rooms: any[],
  staff: any[],
  inventory: any[],
  currentStore: StoreRef
) {
  const scopedAppointments = appointments.filter(
    (row: any) => !currentStore?.id || row.store_id === currentStore.id
  );
  const scopedOrders = orderHistory.filter(
    (row: any) => !currentStore?.id || row.store_id === currentStore.id
  );
  const scopedRooms = rooms.filter(
    (row: any) => !currentStore?.id || row.store_id === currentStore.id
  );
  const scopedStaff = staff.filter(
    (row: any) => !currentStore?.id || row.store_id === currentStore.id
  );
  const scopedInventory = inventory.filter(
    (row: any) => !currentStore?.id || row.store_id === currentStore.id
  );

  const roomStatus = {
    vacant: scopedRooms.filter((row: any) => row.status === 'VACANT').length,
    occupied: scopedRooms.filter((row: any) => row.status === 'OCCUPIED').length,
    cleaning: scopedRooms.filter((row: any) => row.status === 'CLEANING').length
  };

  const staffStatus = {
    onDuty: scopedStaff.filter((row: any) => getDefaultDutyStatus(row.dutyStatus) === 'ON_DUTY').length,
    break: scopedStaff.filter((row: any) => getDefaultDutyStatus(row.dutyStatus) === 'BREAK').length,
    offDuty: scopedStaff.filter((row: any) => getDefaultDutyStatus(row.dutyStatus) === 'OFF_DUTY').length
  };

  const alerts = {
    conflictedAppointments: scopedAppointments.filter(
      (row: any) => Array.isArray(row.conflicts) && row.conflicts.length > 0
    ).length,
    unassignedAppointments: scopedAppointments.filter((row: any) => !row.assignedStaffId).length,
    lowStockItems: scopedInventory.filter(
      (row: any) => Number(row.stock || 0) <= Number(row.alertLevel || 0)
    ).length,
    noAvailableTherapistAppointments: scopedAppointments.filter(
      (row: any) => row.assignedStaffId === null
    ).length
  };
  const totalAttentionItems =
    alerts.conflictedAppointments +
    alerts.unassignedAppointments +
    alerts.lowStockItems +
    alerts.noAvailableTherapistAppointments;

  const health =
    alerts.conflictedAppointments > 0 || alerts.noAvailableTherapistAppointments > 0
      ? '擁擠'
      : alerts.lowStockItems > 0 || alerts.unassignedAppointments > 0
        ? '注意'
        : '順暢';

  return {
    summary: {
      todayAppointments: scopedAppointments.length,
      inProgressServices: scopedOrders.filter((row: any) => row.status === 'in_progress').length,
      completedOrders: scopedOrders.filter((row: any) => row.status === 'completed').length,
      todayRevenue: scopedOrders
        .filter((row: any) => row.status === 'completed')
        .reduce((sum: number, row: any) => sum + Number(row.grandTotal || row.total || 0), 0)
    },
    roomStatus,
    staffStatus,
    alerts: {
      ...alerts,
      totalAttentionItems
    },
    health
  };
}
