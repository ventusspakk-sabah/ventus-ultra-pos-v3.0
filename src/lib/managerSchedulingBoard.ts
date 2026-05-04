import { getDefaultDutyStatus } from './dutyStatus';
import { findAppointmentConflicts, findReplacementTherapists } from './schedulingConflict';
import { buildStoreDailyScheduleSummary } from './scheduleSummary';

type StoreRef = { id?: string } | null | undefined;

export function buildManagerSchedulingBoard(
  staff: any[],
  appointments: any[],
  orders: any[],
  rooms: any[],
  currentStore: StoreRef
) {
  const storeStaff = staff.filter((member: any) => !currentStore?.id || member.store_id === currentStore.id);
  const storeAppointments = appointments.filter(
    (appointment: any) => !currentStore?.id || appointment.store_id === currentStore.id
  );
  const summary = buildStoreDailyScheduleSummary(storeStaff, appointments, orders, rooms, currentStore);
  const unresolvedAppointments = storeAppointments
    .map((appointment: any) => {
      const conflicts = appointment.assignedStaffId
        ? findAppointmentConflicts(appointment, storeAppointments, orders)
        : [];
      const replacements =
        conflicts.length > 0 || !appointment.assignedStaffId
          ? findReplacementTherapists(appointment, storeStaff, storeAppointments, orders)
          : [];

      return {
        ...appointment,
        conflicts,
        replacements
      };
    })
    .filter((appointment: any) => !appointment.assignedStaffId || appointment.conflicts.length > 0);
  const workloadRows = summary.map((row: any) => ({
    ...row,
    canTakeNextBooking: row.dutyStatus !== 'OFF_DUTY' && row.inProgressCount === 0
  }));

  return {
    overview: {
      onDutyCount: storeStaff.filter((member: any) => getDefaultDutyStatus(member.dutyStatus) === 'ON_DUTY').length,
      breakCount: storeStaff.filter((member: any) => getDefaultDutyStatus(member.dutyStatus) === 'BREAK').length,
      offDutyCount: storeStaff.filter((member: any) => getDefaultDutyStatus(member.dutyStatus) === 'OFF_DUTY').length,
      scheduledCount: summary.filter((row: any) => row.appointmentCount > 0 || row.inProgressCount > 0).length
    },
    unresolvedAppointments,
    workloadRows
  };
}
