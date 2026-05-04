import { canAssignAppointmentToStaff, getDefaultDutyStatus } from './dutyStatus';

const DEFAULT_DURATION_MINUTES = 60;

type SchedulableAppointment = {
  id?: string;
  date?: string;
  time?: string;
  assignedStaffId?: string;
  store_id?: string;
};

type StaffMember = {
  id?: string;
  name?: string;
  dutyStatus?: string | null;
  store_id?: string | null;
};

type OrderAssignment = {
  staffId?: string;
};

type SchedulableOrder = {
  id?: string;
  timestamp?: string;
  createdAt?: string;
  assignedStaff?: OrderAssignment[];
  store_id?: string;
  status?: string;
};

function toMinutes(time: string) {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}

function getOrderDateTime(order: SchedulableOrder) {
  const value = order.timestamp || order.createdAt;
  if (!value) return null;

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;

  const date = parsed.toISOString().slice(0, 10);
  const time = `${String(parsed.getUTCHours()).padStart(2, '0')}:${String(parsed.getUTCMinutes()).padStart(2, '0')}`;

  return { date, time };
}

function hasOrderConflict(target: SchedulableAppointment, order: SchedulableOrder) {
  if (order.store_id !== target.store_id) return false;
  if (!['in_progress', 'pending_room', 'assigned'].includes(order.status || '')) return false;
  if (!(order.assignedStaff || []).some((assigned) => assigned.staffId === target.assignedStaffId)) return false;

  const orderDateTime = getOrderDateTime(order);
  if (!orderDateTime) return false;

  return hasTimeOverlap(
    target.date || '',
    target.time || '',
    DEFAULT_DURATION_MINUTES,
    orderDateTime.date,
    orderDateTime.time,
    DEFAULT_DURATION_MINUTES
  );
}

export function hasTimeOverlap(
  leftDate: string,
  leftTime: string,
  leftDuration = DEFAULT_DURATION_MINUTES,
  rightDate: string,
  rightTime: string,
  rightDuration = DEFAULT_DURATION_MINUTES
) {
  if (!leftDate || !rightDate || leftDate !== rightDate) return false;

  const leftStart = toMinutes(leftTime);
  const leftEnd = leftStart + leftDuration;
  const rightStart = toMinutes(rightTime);
  const rightEnd = rightStart + rightDuration;

  return leftStart < rightEnd && rightStart < leftEnd;
}

export function findAppointmentConflicts(
  target: SchedulableAppointment,
  appointments: SchedulableAppointment[],
  orders: SchedulableOrder[]
) {
  const appointmentConflicts = appointments.filter((appointment) =>
    appointment.id !== target.id &&
    appointment.store_id === target.store_id &&
    Boolean(appointment.assignedStaffId) &&
    appointment.assignedStaffId === target.assignedStaffId &&
    hasTimeOverlap(
      target.date || '',
      target.time || '',
      DEFAULT_DURATION_MINUTES,
      appointment.date || '',
      appointment.time || '',
      DEFAULT_DURATION_MINUTES
    )
  );

  const orderConflicts = orders.filter((order) => hasOrderConflict(target, order));

  return [...appointmentConflicts, ...orderConflicts];
}

export function findReplacementTherapists(
  target: SchedulableAppointment,
  staff: StaffMember[],
  appointments: SchedulableAppointment[],
  orders: SchedulableOrder[]
) {
  return staff
    .filter((member) => canAssignAppointmentToStaff(member, target.store_id))
    .filter((member) => {
      const assignedTarget = {
        ...target,
        assignedStaffId: member.id
      };

      return findAppointmentConflicts(assignedTarget, appointments, orders).length === 0;
    })
    .sort((left, right) => {
      const leftRank = getDefaultDutyStatus(left.dutyStatus) === 'ON_DUTY' ? 0 : 1;
      const rightRank = getDefaultDutyStatus(right.dutyStatus) === 'ON_DUTY' ? 0 : 1;
      return leftRank - rightRank;
    });
}
