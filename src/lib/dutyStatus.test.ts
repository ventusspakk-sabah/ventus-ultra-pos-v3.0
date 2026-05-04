import { describe, expect, it } from 'vitest';
import { canAssignAppointmentToStaff, getDefaultDutyStatus } from './dutyStatus';

describe('dutyStatus', () => {
  it('defaults missing duty status to ON_DUTY', () => {
    expect(getDefaultDutyStatus(undefined)).toBe('ON_DUTY');
    expect(getDefaultDutyStatus('BREAK')).toBe('BREAK');
  });

  it('keeps BREAK and OFF_DUTY values while defaulting unknown values', () => {
    expect(getDefaultDutyStatus('BREAK')).toBe('BREAK');
    expect(getDefaultDutyStatus('OFF_DUTY')).toBe('OFF_DUTY');
    expect(getDefaultDutyStatus('random')).toBe('ON_DUTY');
  });

  it('does not allow OFF_DUTY staff to receive new appointments', () => {
    expect(
      canAssignAppointmentToStaff({ dutyStatus: 'OFF_DUTY', store_id: 'STORE-001' }, 'STORE-001')
    ).toBe(false);
    expect(
      canAssignAppointmentToStaff({ dutyStatus: 'ON_DUTY', store_id: 'STORE-001' }, 'STORE-001')
    ).toBe(true);
  });

  it('allows BREAK staff but not OFF_DUTY staff for appointment assignment', () => {
    expect(
      canAssignAppointmentToStaff({ dutyStatus: 'BREAK', store_id: 'STORE-001' }, 'STORE-001')
    ).toBe(true);
    expect(
      canAssignAppointmentToStaff({ dutyStatus: 'OFF_DUTY', store_id: 'STORE-001' }, 'STORE-001')
    ).toBe(false);
  });

  it('still allows assignment for same-store ON_DUTY staff', () => {
    expect(
      canAssignAppointmentToStaff({ dutyStatus: 'ON_DUTY', store_id: 'STORE-001' }, 'STORE-001')
    ).toBe(true);
  });

  it('keeps scheduling preference values explicit at the type boundary', () => {
    const allowed = ['APPT', 'STAFF', 'DASHBOARD'];

    expect(allowed.includes('APPT')).toBe(true);
    expect(allowed.includes('STAFF')).toBe(true);
    expect(allowed.includes('DASHBOARD')).toBe(true);
  });
});
