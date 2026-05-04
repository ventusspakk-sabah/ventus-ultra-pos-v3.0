import { describe, expect, it } from 'vitest';
import Database from 'better-sqlite3';
import { ensureReceiptTables } from './receiptService';
import { buildTaxSummary, buildEinvoicePreview } from './taxService';

describe('taxService', () => {
  it('應彙總指定區間 receipts 的應稅銷售與發票數', () => {
    const db = new Database(':memory:');
    db.exec('CREATE TABLE orders (id TEXT PRIMARY KEY, total_price REAL NOT NULL, items JSON NOT NULL, status TEXT);');
    ensureReceiptTables(db as any);
    db.prepare('INSERT INTO orders (id, total_price, items, status) VALUES (?,?,?,?)').run('o1', 100, '[]', 'paid');
    db.prepare(
      `INSERT INTO receipts (id, idempotency_key, order_id, store_id, operator_name, items_json, subtotal, tax, discount, total, payments_json, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
    ).run('r1', 'k1', 'o1', 'S1', 'Cashier', '[]', 100, 0, 0, 100, '[]', 1000);

    const summary = buildTaxSummary(db as any, { from: 1, to: 2000 });
    expect(summary.invoiceCount).toBe(1);
    expect(summary.taxableSales).toBe(100);
  });

  it('應生成 e-invoice 預覽資料列', () => {
    const db = new Database(':memory:');
    db.exec('CREATE TABLE orders (id TEXT PRIMARY KEY, total_price REAL NOT NULL, items JSON NOT NULL, status TEXT);');
    ensureReceiptTables(db as any);
    db.prepare('INSERT INTO orders (id, total_price, items, status) VALUES (?,?,?,?)').run('o1', 88, '[]', 'paid');
    db.prepare(
      `INSERT INTO receipts (id, idempotency_key, order_id, store_id, operator_name, items_json, subtotal, tax, discount, total, payments_json, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
    ).run('r1', 'k1', 'o1', 'STORE-001', 'Cashier', '[]', 88, 0, 0, 88, '[]', 1000);
    const preview = buildEinvoicePreview(db as any, { from: 1, to: 2000 });
    expect(preview).toHaveLength(1);
    expect(preview[0].receipt_id).toBe('r1');
    expect(preview[0].currency).toBe('MYR');
  });
});

