export type DutyStatus = 'ON_DUTY' | 'BREAK' | 'OFF_DUTY';

export function getDefaultDutyStatus(value?: string | null): DutyStatus {
  if (value === 'ON_DUTY' || value === 'BREAK' || value === 'OFF_DUTY') {
    return value;
  }

  return 'ON_DUTY';
}

type StaffWithDutyStatus = {
  dutyStatus?: string | null;
  store_id?: string | null;
} | null | undefined;

export function canAssignAppointmentToStaff(
  staff: StaffWithDutyStatus,
  currentStoreId?: string
) {
  if (!staff) return false;
  if (currentStoreId && staff.store_id && staff.store_id !== currentStoreId) return false;

  return getDefaultDutyStatus(staff.dutyStatus) !== 'OFF_DUTY';
}
