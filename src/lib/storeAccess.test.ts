import { describe, expect, it } from 'vitest';
import { canSwitchStore, resolveStaffStoreAssignment, resolveStoreForUser } from './storeAccess';

describe('storeAccess', () => {
  it('Admin 與 Owner 可切換任意門店', () => {
    expect(canSwitchStore('Admin')).toBe(true);
    expect(canSwitchStore('Owner')).toBe(true);
    expect(canSwitchStore('Manager')).toBe(false);
  });

  it('員工若綁定 store_id，登入後應落到自己的門店', () => {
    const stores = [
      { id: 'STORE-001', name: 'HQ' },
      { id: 'STORE-002', name: 'PJ' }
    ];
    const resolved = resolveStoreForUser({ role: 'Cashier', store_id: 'STORE-002' } as any, stores as any[], stores[0] as any);
    expect(resolved?.id).toBe('STORE-002');
  });

  it('未綁定門店的 Admin 應保留目前選定門店', () => {
    const stores = [
      { id: 'STORE-001', name: 'HQ' },
      { id: 'STORE-002', name: 'PJ' }
    ];
    const resolved = resolveStoreForUser({ role: 'Admin' } as any, stores as any[], stores[0] as any);
    expect(resolved?.id).toBe('STORE-001');
  });

  it('只有可切店角色能跨店指派員工', () => {
    expect(resolveStaffStoreAssignment(false, 'STORE-001', 'STORE-002')).toBe('STORE-001');
    expect(resolveStaffStoreAssignment(true, 'STORE-001', 'STORE-002')).toBe('STORE-002');
  });
});
