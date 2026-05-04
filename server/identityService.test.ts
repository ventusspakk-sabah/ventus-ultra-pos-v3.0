import { describe, expect, it } from 'vitest';
import Database from 'better-sqlite3';
import { bootstrapMerchant, createStore, ensureIdentityTables, getMerchantProfile, listEmployeeAccounts, upsertEmployeeAccount } from './identityService';

describe('identityService', () => {
  it('應初始化商戶、預設門店與唯一 admin 帳號', () => {
    const db = new Database(':memory:');
    ensureIdentityTables(db as any);
    const result = bootstrapMerchant(db as any, {
      businessName: 'Ventus Spa',
      adminName: 'Owner Admin',
      adminPin: '2222'
    });

    expect(result.merchant.business_name).toBe('Ventus Spa');
    expect(result.store.name).toContain('Main');
    expect(result.admin.can_login).toBe(1);
    expect(result.admin.role).toBe('Admin');
  });

  it('免費版應允許員工建檔，但不可啟用登入', () => {
    const db = new Database(':memory:');
    ensureIdentityTables(db as any);
    const boot = bootstrapMerchant(db as any, {
      businessName: 'Ventus Spa',
      adminName: 'Owner Admin',
      adminPin: '2222'
    });

    const employee = upsertEmployeeAccount(db as any, {
      merchantId: boot.merchant.id,
      storeId: boot.store.id,
      name: 'Therapist A',
      role: 'Therapist',
      pin: '1234',
      canLogin: true
    }, {
      canCreateStaffLogin: false
    });

    expect(employee.can_login).toBe(0);
    expect(employee.pin).toBeNull();
  });

  it('付費版應可建立員工登入 PIN', () => {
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

    const employees = listEmployeeAccounts(db as any, boot.merchant.id);
    expect(employees).toHaveLength(2);
    const cashier = employees.find((x: any) => x.name === 'Cashier B');
    expect(cashier.can_login).toBe(1);
    expect(cashier.pin).toBe('5678');
  });

  it('商戶應可建立多個門店，且員工可綁定指定門店', () => {
    const db = new Database(':memory:');
    ensureIdentityTables(db as any);
    const boot = bootstrapMerchant(db as any, {
      businessName: 'Ventus Spa',
      adminName: 'Owner Admin',
      adminPin: '2222'
    });

    const branch = createStore(db as any, {
      merchantId: boot.merchant.id,
      name: 'Ventus PJ Branch',
      code: 'PJ',
      isMain: false
    });

    const employee = upsertEmployeeAccount(db as any, {
      merchantId: boot.merchant.id,
      storeId: branch.id,
      name: 'Branch Cashier',
      role: 'Cashier',
      pin: '5678',
      canLogin: true
    }, {
      canCreateStaffLogin: true
    });

    const profile = getMerchantProfile(db as any);
    expect(profile.stores).toHaveLength(2);
    expect(profile.stores.some((s: any) => s.id === branch.id)).toBe(true);
    expect(employee.store_id).toBe(branch.id);
  });
});
