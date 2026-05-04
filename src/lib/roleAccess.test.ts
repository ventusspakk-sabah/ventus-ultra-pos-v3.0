import { describe, expect, it } from 'vitest';
import { canAccessModule, canUseQuickAction, getVisibleModules } from './roleAccess';

describe('roleAccess', () => {
  it('Cashier 只能看到收銀相關模組', () => {
    const mods = getVisibleModules('Cashier', ['POS', 'ROOM', 'RESIT', 'DASHBOARD', 'STAFF', 'SETTINGS']);
    expect(mods).toEqual(['POS', 'ROOM', 'RESIT']);
    expect(canAccessModule('Cashier', 'STAFF')).toBe(false);
  });

  it('Therapist 不應看到管理模組，但可看房態與預約', () => {
    expect(canAccessModule('Therapist', 'ROOM')).toBe(true);
    expect(canAccessModule('Therapist', 'APPT')).toBe(true);
    expect(canAccessModule('Therapist', 'COMMISSION')).toBe(true);
    expect(canAccessModule('Therapist', 'DASHBOARD')).toBe(false);
    expect(canAccessModule('Therapist', 'SETTINGS')).toBe(false);
  });

  it('Manager 可用佣金快捷操作，但 Therapist 不可', () => {
    expect(canUseQuickAction('Manager', 'COMMISSION')).toBe(true);
    expect(canUseQuickAction('Therapist', 'COMMISSION')).toBe(false);
  });

  it('Manager 應可見報表、庫存與審核模組', () => {
    const mods = getVisibleModules('Manager', ['REPORTS', 'INVENTORY', 'APPROVAL', 'SETTINGS']);
    expect(mods).toEqual(['REPORTS', 'INVENTORY', 'APPROVAL']);
    expect(canAccessModule('Manager', 'REPORTS')).toBe(true);
    expect(canAccessModule('Manager', 'INVENTORY')).toBe(true);
    expect(canAccessModule('Manager', 'APPROVAL')).toBe(true);
    expect(canAccessModule('Manager', 'SETTINGS')).toBe(false);
  });
});
