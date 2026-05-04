import { describe, expect, it } from 'vitest';
import Database from 'better-sqlite3';
import { getUserFromPin, hasPermission } from './rbac';
import { bootstrapMerchant, ensureIdentityTables, upsertEmployeeAccount } from './identityService';

describe('rbac', () => {
  it('可以從 PIN 取得使用者', () => {
    const u = getUserFromPin('8888');
    expect(u?.role).toBe('Owner');
  });

  it('Owner 應有退款權限', () => {
    const u = getUserFromPin('8888');
    expect(hasPermission(u, 'sales.refund')).toBe(true);
  });

  it('Cashier 預設無退款權限', () => {
    const u = getUserFromPin('1111');
    expect(hasPermission(u, 'sales.refund')).toBe(false);
  });

  it('付費版員工 PIN 應可從 employee_accounts 取得使用者', () => {
    const db = new Database(':memory:');
    ensureIdentityTables(db as any);
    const boot = bootstrapMerchant(db as any, {
      businessName: 'Ventus Spa',
      adminName: 'Owner Admin',
      adminPin: '2222'
    });
    upsertEmployeeAccount(db as any, {
      merchantId: boot.merchant.id,
      storeId: boot.store.id,
      name: 'Cashier B',
      role: 'Cashier',
      pin: '5678',
      canLogin: true
    }, {
      canCreateStaffLogin: true
    });

    const u = getUserFromPin('5678', db as any);
    expect(u?.name).toBe('Cashier B');
    expect(u?.role).toBe('Cashier');
  });
});
