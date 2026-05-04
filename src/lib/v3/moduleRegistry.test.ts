import { describe, expect, it } from 'vitest';
import { getPrimaryModules, getVisiblePrimaryModules, normalizeModuleId } from './moduleRegistry';

describe('moduleRegistry', () => {
  it('keeps the flagship workspace order stable', () => {
    expect(getPrimaryModules().map((module) => module.id)).toEqual([
      'POS',
      'ROOM',
      'RESIT',
      'CASH',
      'CUSTOMER',
      'INVENTORY',
      'REPORTS',
      'STAFF',
      'APPROVAL',
      'SETTINGS'
    ]);
  });

  it('normalizes legacy aliases into the registry ids', () => {
    expect(normalizeModuleId('DASHBOARD')).toBe('REPORTS');
    expect(normalizeModuleId('RECEIPT')).toBe('RESIT');
    expect(normalizeModuleId('ORDERS')).toBe('RESIT');
    expect(normalizeModuleId('POS')).toBe('POS');
  });

  it('filters modules by role while preserving flagship order', () => {
    const cashier = getVisiblePrimaryModules('Cashier').map((module) => module.id);
    const therapist = getVisiblePrimaryModules('Therapist').map((module) => module.id);
    const manager = getVisiblePrimaryModules('Manager').map((module) => module.id);

    expect(cashier).toEqual(['POS', 'ROOM', 'RESIT', 'CASH']);
    expect(therapist).toEqual(['ROOM', 'RESIT', 'STAFF']);
    expect(manager).toEqual(['POS', 'ROOM', 'RESIT', 'CASH', 'CUSTOMER', 'INVENTORY', 'REPORTS', 'STAFF', 'APPROVAL']);
  });
});
