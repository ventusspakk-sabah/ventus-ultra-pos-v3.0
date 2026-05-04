import { describe, expect, it } from 'vitest';
import Database from 'better-sqlite3';
import { ensureReceiptTables } from './receiptService';
import { ensureRefundTables } from './refundService';
import { buildSalesSummary, exportReceiptsCsv, exportSalesSummaryPdf } from './reportService';

describe('reportService', () => {
  it('buildSalesSummary 應計算銷售/退款/淨額', () => {
    const db = new Database(':memory:');
    db.exec('CREATE TABLE orders (id TEXT PRIMARY KEY, total_price REAL NOT NULL, items JSON NOT NULL, status TEXT);');
    ensureReceiptTables(db as any);
    ensureRefundTables(db as any);
    db.prepare('INSERT INTO orders (id, total_price, items, status) VALUES (?,?,?,?)').run('o1', 100, '[]', 'paid');
    db.prepare(
      `INSERT INTO receipts (id, idempotency_key, order_id, store_id, operator_name, items_json, subtotal, tax, discount, total, payments_json, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
    ).run('r1', 'k1', 'o1', null, null, '[]', 100, 0, 0, 100, JSON.stringify([{ method: 'CASH', amt: 100 }]), 10);
    db.prepare(
      `INSERT INTO refund_receipts (id, idempotency_key, receipt_id, order_id, refund_total, reason, created_at)
       VALUES (?,?,?,?,?,?,?)`
    ).run('rf1', 'rk1', 'r1', 'o1', 20, 'partial', 20);

    const s = buildSalesSummary(db as any, {});
    expect(s.totalSales).toBe(100);
    expect(s.totalRefunds).toBe(20);
    expect(s.netSales).toBe(80);
    expect(s.paymentBreakdown.CASH).toBe(100);
  });

  it('exportReceiptsCsv 應輸出含標題的 CSV', () => {
    const db = new Database(':memory:');
    db.exec('CREATE TABLE orders (id TEXT PRIMARY KEY, total_price REAL NOT NULL, items JSON NOT NULL, status TEXT);');
    ensureReceiptTables(db as any);
    db.prepare('INSERT INTO orders (id, total_price, items, status) VALUES (?,?,?,?)').run('o1', 100, '[]', 'paid');
    db.prepare(
      `INSERT INTO receipts (id, idempotency_key, order_id, store_id, operator_name, items_json, subtotal, tax, discount, total, payments_json, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
    ).run('r1', 'k1', 'o1', null, null, '[]', 100, 0, 0, 100, '[]', 10);
    const csv = exportReceiptsCsv(db as any, {});
    expect(csv.split('\n')[0]).toContain('receipt_id');
    expect(csv).toContain('r1');
  });

  it('exportSalesSummaryPdf 應輸出 PDF buffer', () => {
    const db = new Database(':memory:');
    db.exec('CREATE TABLE orders (id TEXT PRIMARY KEY, total_price REAL NOT NULL, items JSON NOT NULL, status TEXT);');
    ensureReceiptTables(db as any);
    ensureRefundTables(db as any);
    db.prepare('INSERT INTO orders (id, total_price, items, status) VALUES (?,?,?,?)').run('o1', 106, '[]', 'paid');
    db.prepare(
      `INSERT INTO receipts (id, idempotency_key, order_id, store_id, operator_name, items_json, subtotal, tax, discount, total, payments_json, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
    ).run('r1', 'k1', 'o1', 'STORE-001', 'Admin', '[]', 100, 6, 0, 106, JSON.stringify([{ method: 'CASH', amt: 106 }]), 10);

    const pdf = exportSalesSummaryPdf(db as any, {
      title: 'Ventus Monthly Summary',
      storeName: 'Ventus KL HQ'
    });

    expect(Buffer.isBuffer(pdf)).toBe(true);
    expect(pdf.toString('latin1', 0, 8)).toContain('%PDF');
    expect(pdf.toString('latin1')).toContain('/Type /Page');
  });
});
