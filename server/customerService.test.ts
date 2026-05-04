import { describe, expect, it } from 'vitest';
import Database from 'better-sqlite3';
import { ensureCustomerTables, upsertCustomer, adjustCustomerWallet, listCustomers, getCustomerById } from './customerService';

describe('customerService', () => {
  it('應建立 customer 並可更新錢包台帳', () => {
    const db = new Database(':memory:');
    ensureCustomerTables(db as any);

    upsertCustomer(db as any, { id: 'C1', name: 'Alice', phone: '0123456789', wallet_balance: 0, is_agent: 0 });
    adjustCustomerWallet(db as any, { customerId: 'C1', delta: 50, type: 'topup', note: 'Topup' });
    adjustCustomerWallet(db as any, { customerId: 'C1', delta: -10, type: 'spend', note: 'Spend' });

    const c = getCustomerById(db as any, 'C1');
    expect(c.wallet_balance).toBe(40);

    const rows = listCustomers(db as any, { limit: 10, offset: 0 });
    expect(rows).toHaveLength(1);
    expect(rows[0].name).toBe('Alice');
  });
});

