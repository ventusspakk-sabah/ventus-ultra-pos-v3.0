import { describe, expect, it } from 'vitest';
import Database from 'better-sqlite3';
import { ensureReceiptTables, listReceipts } from './receiptService';

describe('receiptService listReceipts', () => {
  it('應按 created_at DESC 回傳並支援 limit/offset', () => {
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

    db.prepare('INSERT INTO orders (id, total_price, items, status) VALUES (?,?,?,?)').run('o1', 10, '[]', 'completed');
    db.prepare('INSERT INTO orders (id, total_price, items, status) VALUES (?,?,?,?)').run('o2', 20, '[]', 'completed');

    // create two receipts with different created_at
    db.prepare(
      `INSERT INTO receipts (id, idempotency_key, order_id, store_id, operator_name, items_json, subtotal, tax, discount, total, payments_json, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
    ).run('r1', 'k1', 'o1', null, null, '[]', 10, 0, 0, 10, '[]', 1000);
    db.prepare(
      `INSERT INTO receipts (id, idempotency_key, order_id, store_id, operator_name, items_json, subtotal, tax, discount, total, payments_json, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
    ).run('r2', 'k2', 'o2', null, null, '[]', 20, 0, 0, 20, '[]', 2000);

    const all = listReceipts(db as any, { limit: 10, offset: 0 });
    expect(all[0].id).toBe('r2');
    expect(all[1].id).toBe('r1');

    const page = listReceipts(db as any, { limit: 1, offset: 1 });
    expect(page).toHaveLength(1);
    expect(page[0].id).toBe('r1');
  });
});

