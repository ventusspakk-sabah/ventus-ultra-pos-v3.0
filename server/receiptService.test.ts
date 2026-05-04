import { describe, expect, it } from 'vitest';
import Database from 'better-sqlite3';
import { createReceipt, ensureReceiptTables } from './receiptService';

describe('receiptService', () => {
  it('createReceipt 應支援 idempotency（同 key 不重複插入）', () => {
    const db = new Database(':memory:');
    db.exec(`
      CREATE TABLE orders (
        id TEXT PRIMARY KEY,
        total_price REAL NOT NULL,
        items JSON NOT NULL,
        status TEXT
      );
    `);
    ensureReceiptTables(db as any);
    db.prepare('INSERT INTO orders (id, total_price, items, status) VALUES (?,?,?,?)').run(
      'o1',
      100,
      JSON.stringify([{ id: 'i1', qty: 1 }]),
      'completed'
    );

    const r1 = createReceipt(db as any, { idempotencyKey: 'k1', orderId: 'o1', payments: [{ method: 'CASH', amt: 100 }] });
    const r2 = createReceipt(db as any, { idempotencyKey: 'k1', orderId: 'o1', payments: [{ method: 'CASH', amt: 100 }] });

    expect(r1.id).toBe(r2.id);
    const count = db.prepare('SELECT COUNT(1) AS c FROM receipts').get() as any;
    expect(count.c).toBe(1);
  });
});

