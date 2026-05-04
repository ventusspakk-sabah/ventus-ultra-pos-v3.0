export type RefundPayload = {
  idempotencyKey: string;
  receiptId: string;
  reason?: string;
  operatorId?: string | null;
};

import { recordRefundFromReceipt } from './stockService';

export function ensureRefundTables(db: any) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS refund_receipts (
      id TEXT PRIMARY KEY,
      idempotency_key TEXT UNIQUE,
      receipt_id TEXT NOT NULL,
      order_id TEXT NOT NULL,
      refund_total REAL NOT NULL,
      reason TEXT,
      created_at INTEGER NOT NULL
    );
  `);
}

function insertCommissionAdjustment(db: any, userId: string, userType: string, delta: number, relatedId: string, desc: string) {
  const last = db
    .prepare('SELECT balance FROM commission_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1')
    .get(userId) as any;
  const current = last ? Number(last.balance) : 0;
  const next = current + delta;
  db.prepare(
    `
    INSERT INTO commission_transactions (id, user_id, user_type, type, amount, balance, related_id, description, operator_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `
  ).run(
    `adj-${Date.now()}-${userId}`,
    userId,
    userType,
    'adjust',
    delta,
    next,
    relatedId,
    desc,
    null,
    Date.now()
  );
}

/**
 * v1：先做「全額退款」閉環（對標 Loyverse 的 Refund Receipt）
 * - 生成 refund_receipt（含 idempotency）
 * - 對應回滾佣金（staff/agent）
 * - 將 order 標記 refunded
 */
export function createFullRefund(db: any, payload: RefundPayload) {
  if (!payload.idempotencyKey) throw new Error('idempotencyKey required');
  if (!payload.receiptId) throw new Error('receiptId required');

  const existing = db.prepare('SELECT * FROM refund_receipts WHERE idempotency_key = ?').get(payload.idempotencyKey);
  if (existing) return existing;

  const receipt = db.prepare('SELECT * FROM receipts WHERE id = ?').get(payload.receiptId) as any;
  if (!receipt) throw new Error('receipt not found');

  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(receipt.order_id) as any;
  if (!order) throw new Error('order not found');

  const refundTotal = Number(receipt.total ?? 0) || 0;
  const id = `RFD-${Date.now()}-${Math.random().toString(16).slice(2)}`;

  db.transaction(() => {
    db.prepare(
      `
      INSERT INTO refund_receipts (id, idempotency_key, receipt_id, order_id, refund_total, reason, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `
    ).run(id, payload.idempotencyKey, payload.receiptId, receipt.order_id, refundTotal, payload.reason || null, Date.now());

    // Rollback staff commissions (best-effort; relies on cached staff_commissions on orders table)
    const staffComms = order.staff_commissions ? JSON.parse(order.staff_commissions) : null;
    if (staffComms && typeof staffComms === 'object') {
      for (const [staffId, amt] of Object.entries(staffComms)) {
        const n = Number(amt) || 0;
        if (n !== 0) insertCommissionAdjustment(db, String(staffId), 'staff', -n, receipt.order_id, `Refund rollback for ${receipt.order_id}`);
      }
    }

    if (order.agent_id && Number(order.agent_commission) > 0) {
      insertCommissionAdjustment(db, order.agent_id, 'agent', -Number(order.agent_commission), receipt.order_id, `Agent refund rollback for ${receipt.order_id}`);
    }

    // Stock movements (best-effort): retail items return
    try {
      recordRefundFromReceipt(db, { receipt_id: payload.receiptId, items: JSON.parse(receipt.items_json || '[]'), operator_id: payload.operatorId || null });
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn('recordRefundFromReceipt failed:', e);
    }

    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run('refunded', receipt.order_id);
  })();

  return db.prepare('SELECT * FROM refund_receipts WHERE id = ?').get(id);
}
