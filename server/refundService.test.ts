import { describe, expect, it } from 'vitest';
import Database from 'better-sqlite3';

import { ensureReceiptTables } from './receiptService';
import { ensureRefundTables, createFullRefund } from './refundService';

describe('refundService', () => {
  it('應建立 refund_receipt 並依 idempotency 防重', () => {
    const db = new Database(':memory:');
    db.exec(`
      CREATE TABLE orders (
        id TEXT PRIMARY KEY,
        total_price REAL NOT NULL,
        items JSON NOT NULL,
        status TEXT,
        staff_commissions JSON,
        agent_id TEXT,
        agent_commission REAL
      );
      CREATE TABLE commission_transactions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        user_type TEXT NOT NULL,
        type TEXT NOT NULL,
        amount REAL NOT NULL,
        balance REAL NOT NULL,
        related_id TEXT,
        description TEXT,
        operator_id TEXT,
        created_at INTEGER NOT NULL
      );
    `);
    ensureReceiptTables(db as any);
    ensureRefundTables(db as any);

    db.prepare('INSERT INTO orders (id, total_price, items, status, staff_commissions, agent_id, agent_commission) VALUES (?,?,?,?,?,?,?)').run(
      'o1',
      100,
      JSON.stringify([{ id: 'i1', qty: 1, price: 100 }]),
      'paid',
      JSON.stringify({ S1: 10 }),
      'A1',
      5
    );

    // Seed commission balances
    db.prepare(
      'INSERT INTO commission_transactions (id, user_id, user_type, type, amount, balance, related_id, description, operator_id, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)'
    ).run('tx1', 'S1', 'staff', 'earn', 10, 10, 'o1', 'earn', null, 1);
    db.prepare(
      'INSERT INTO commission_transactions (id, user_id, user_type, type, amount, balance, related_id, description, operator_id, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)'
    ).run('tx2', 'A1', 'agent', 'earn', 5, 5, 'o1', 'earn', null, 2);

    db.prepare(
      `INSERT INTO receipts (id, idempotency_key, order_id, store_id, operator_name, items_json, subtotal, tax, discount, total, payments_json, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
    ).run('r1', 'pay-o1', 'o1', null, 'Cashier', JSON.stringify([{ id: 'i1', qty: 1 }]), 100, 0, 0, 100, JSON.stringify([{ method: 'CASH', amt: 100 }]), 10);

    const rf1 = createFullRefund(db as any, { idempotencyKey: 'rf-k1', receiptId: 'r1', reason: 'test' });
    const rf2 = createFullRefund(db as any, { idempotencyKey: 'rf-k1', receiptId: 'r1', reason: 'test' });
    expect(rf1.id).toBe(rf2.id);

    // staff balance should be reduced by 10 (to 0)
    const s1Last = db.prepare('SELECT balance FROM commission_transactions WHERE user_id=? ORDER BY created_at DESC LIMIT 1').get('S1') as any;
    expect(s1Last.balance).toBe(0);
    // agent balance should be reduced by 5 (to 0)
    const a1Last = db.prepare('SELECT balance FROM commission_transactions WHERE user_id=? ORDER BY created_at DESC LIMIT 1').get('A1') as any;
    expect(a1Last.balance).toBe(0);
  });
});

