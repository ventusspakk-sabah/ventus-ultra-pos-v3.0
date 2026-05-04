export type ReceiptPayload = {
  idempotencyKey: string;
  orderId: string;
  storeId?: string | null;
  operatorName?: string | null;
  payments: any[];
};

import { recordSaleFromReceipt } from './stockService';

export function ensureReceiptTables(db: any) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS receipts (
      id TEXT PRIMARY KEY,
      idempotency_key TEXT UNIQUE,
      order_id TEXT NOT NULL,
      store_id TEXT,
      operator_name TEXT,
      items_json TEXT NOT NULL,
      subtotal REAL NOT NULL,
      tax REAL NOT NULL,
      discount REAL NOT NULL,
      total REAL NOT NULL,
      payments_json TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
  `);
}

export function createReceipt(db: any, payload: ReceiptPayload) {
  if (!payload.idempotencyKey) throw new Error('idempotencyKey required');
  if (!payload.orderId) throw new Error('orderId required');

  // idempotency
  const existing = (db as any)
    .prepare('SELECT * FROM receipts WHERE idempotency_key = ?')
    .get(payload.idempotencyKey);
  if (existing) {
    return { ...existing, payments: JSON.parse(existing.payments_json), items: JSON.parse(existing.items_json) };
  }

  const orderRow = (db as any).prepare('SELECT * FROM orders WHERE id = ?').get(payload.orderId);
  if (!orderRow) throw new Error('order not found');

  const items = JSON.parse(orderRow.items || '[]');
  const subtotal = Number(orderRow.total_price ?? 0) || 0;
  // Note: current schema doesn't store tax/discount precisely; we keep placeholders until tax/discount engine lands
  const tax = 0;
  const discount = 0;
  const total = subtotal;

  const id = `RCT-${Date.now()}-${Math.random().toString(16).slice(2)}`;

  (db as any)
    .prepare(
      `
      INSERT INTO receipts (
        id, idempotency_key, order_id, store_id, operator_name,
        items_json, subtotal, tax, discount, total, payments_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `
    )
    .run(
      id,
      payload.idempotencyKey,
      payload.orderId,
      payload.storeId || null,
      payload.operatorName || null,
      JSON.stringify(items),
      subtotal,
      tax,
      discount,
      total,
      JSON.stringify(payload.payments || []),
      Date.now()
    );

  // update order status to paid
  (db as any).prepare('UPDATE orders SET status = ? WHERE id = ?').run('paid', payload.orderId);

  const created = (db as any).prepare('SELECT * FROM receipts WHERE id = ?').get(id);
  // Stock movements (best-effort): retail items decrement
  try {
    recordSaleFromReceipt(db, { receipt_id: id, items, operator_id: null });
  } catch (e) {
    // never break checkout
    // eslint-disable-next-line no-console
    console.warn('recordSaleFromReceipt failed:', e);
  }

  return { ...created, payments: JSON.parse(created.payments_json), items: JSON.parse(created.items_json) };
}

export function listReceipts(
  db: any,
  opts: { limit?: number; offset?: number; from?: number; to?: number; storeId?: string | null }
): any[] {
  const limit = Math.min(200, Math.max(1, Number(opts.limit || 50)));
  const offset = Math.max(0, Number(opts.offset || 0));
  const from = opts.from ? Number(opts.from) : null;
  const to = opts.to ? Number(opts.to) : null;
  const storeId = opts.storeId ?? null;

  const where: string[] = [];
  const params: any[] = [];
  if (from) {
    where.push('created_at >= ?');
    params.push(from);
  }
  if (to) {
    where.push('created_at <= ?');
    params.push(to);
  }
  if (storeId) {
    where.push('store_id = ?');
    params.push(storeId);
  }

  const sql = `
    SELECT *
    FROM receipts
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `;
  params.push(limit, offset);

  const rows = (db as any).prepare(sql).all(...params) as any[];
  return rows.map((r) => ({
    ...r,
    payments: JSON.parse(r.payments_json),
    items: JSON.parse(r.items_json)
  }));
}

export function getReceiptById(db: any, id: string) {
  const r = (db as any).prepare('SELECT * FROM receipts WHERE id = ?').get(id);
  if (!r) return null;
  return { ...r, payments: JSON.parse(r.payments_json), items: JSON.parse(r.items_json) };
}
