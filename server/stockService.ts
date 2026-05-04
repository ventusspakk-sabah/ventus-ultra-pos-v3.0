export type StockMovementType = 'sale_out' | 'refund_in' | 'adjust' | 'purchase_in' | 'count_delta';

export function ensureStockTables(db: any) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS inventory_items (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      sku TEXT,
      stock REAL NOT NULL DEFAULT 0,
      alert_level REAL NOT NULL DEFAULT 0,
      price REAL NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS stock_movements (
      id TEXT PRIMARY KEY,
      item_id TEXT NOT NULL,
      type TEXT NOT NULL,
      qty_delta REAL NOT NULL,
      ref_type TEXT,
      ref_id TEXT,
      note TEXT,
      operator_id TEXT,
      created_at INTEGER NOT NULL
    );
  `);
}

export function upsertInventoryItem(db: any, item: { id: string; name: string; sku?: string; stock?: number; alert_level?: number; price?: number }) {
  const existing = db.prepare('SELECT id FROM inventory_items WHERE id = ?').get(item.id);
  if (existing) {
    db.prepare(
      `
      UPDATE inventory_items
      SET name = COALESCE(?, name),
          sku = COALESCE(?, sku),
          stock = COALESCE(?, stock),
          alert_level = COALESCE(?, alert_level),
          price = COALESCE(?, price),
          updated_at = ?
      WHERE id = ?
    `
    ).run(item.name ?? null, item.sku ?? null, item.stock ?? null, item.alert_level ?? null, item.price ?? null, Date.now(), item.id);
  } else {
    db.prepare(
      `
      INSERT INTO inventory_items (id, name, sku, stock, alert_level, price, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `
    ).run(item.id, item.name, item.sku || null, Number(item.stock || 0), Number(item.alert_level || 0), Number(item.price || 0), Date.now());
  }
}

export function adjustStock(db: any, payload: { item_id: string; qty_delta: number; note?: string; operator_id?: string | null }) {
  const row = db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(payload.item_id);
  if (!row) throw new Error('inventory item not found');
  const nextStock = Number(row.stock || 0) + Number(payload.qty_delta || 0);
  const mvId = `STM-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  db.transaction(() => {
    db.prepare('UPDATE inventory_items SET stock = ?, updated_at = ? WHERE id = ?').run(nextStock, Date.now(), payload.item_id);
    db.prepare(
      `
      INSERT INTO stock_movements (id, item_id, type, qty_delta, ref_type, ref_id, note, operator_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `
    ).run(mvId, payload.item_id, 'adjust', payload.qty_delta, 'manual', null, payload.note || null, payload.operator_id || null, Date.now());
  })();
  return db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(payload.item_id);
}

function isInventoryTracked(orderItem: any): boolean {
  // v1 heuristic: retail items affect inventory
  return Boolean(orderItem?.isInventory) || orderItem?.type === 'retail' || orderItem?.cat === '零售' || orderItem?.category === '零售';
}

export function recordSaleFromReceipt(db: any, payload: { receipt_id: string; items: any[]; operator_id?: string | null }) {
  const now = Date.now();
  for (const it of payload.items || []) {
    if (!isInventoryTracked(it)) continue;
    const itemId = String(it.inventoryId || it.id);
    const qty = Number(it.qty || it.quantity || 0) || 0;
    if (qty <= 0) continue;

    const inv = db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(itemId);
    if (!inv) {
      // auto-create placeholder for tracked retail items
      upsertInventoryItem(db, { id: itemId, name: it.name || 'Inventory Item', sku: it.sku, stock: 0, alert_level: 0, price: Number(it.price || 0) });
    }

    const mvId = `STM-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    db.transaction(() => {
      db.prepare('UPDATE inventory_items SET stock = stock - ?, updated_at = ? WHERE id = ?').run(qty, now, itemId);
      db.prepare(
        `
        INSERT INTO stock_movements (id, item_id, type, qty_delta, ref_type, ref_id, note, operator_id, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `
      ).run(mvId, itemId, 'sale_out', -qty, 'receipt', payload.receipt_id, `Sale out by receipt ${payload.receipt_id}`, payload.operator_id || null, now);
    })();
  }
}

export function recordRefundFromReceipt(db: any, payload: { receipt_id: string; items: any[]; operator_id?: string | null }) {
  const now = Date.now();
  for (const it of payload.items || []) {
    if (!isInventoryTracked(it)) continue;
    const itemId = String(it.inventoryId || it.id);
    const qty = Number(it.qty || it.quantity || 0) || 0;
    if (qty <= 0) continue;

    const inv = db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(itemId);
    if (!inv) {
      upsertInventoryItem(db, { id: itemId, name: it.name || 'Inventory Item', sku: it.sku, stock: 0, alert_level: 0, price: Number(it.price || 0) });
    }

    const mvId = `STM-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    db.transaction(() => {
      db.prepare('UPDATE inventory_items SET stock = stock + ?, updated_at = ? WHERE id = ?').run(qty, now, itemId);
      db.prepare(
        `
        INSERT INTO stock_movements (id, item_id, type, qty_delta, ref_type, ref_id, note, operator_id, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `
      ).run(mvId, itemId, 'refund_in', qty, 'receipt', payload.receipt_id, `Refund in by receipt ${payload.receipt_id}`, payload.operator_id || null, now);
    })();
  }
}

export function listInventoryItems(db: any, opts: { limit?: number; offset?: number } = {}) {
  const limit = Math.min(200, Math.max(1, Number(opts.limit || 100)));
  const offset = Math.max(0, Number(opts.offset || 0));
  return db.prepare('SELECT * FROM inventory_items ORDER BY updated_at DESC LIMIT ? OFFSET ?').all(limit, offset);
}

export function listStockMovements(db: any, opts: { limit?: number; offset?: number; itemId?: string } = {}) {
  const limit = Math.min(200, Math.max(1, Number(opts.limit || 200)));
  const offset = Math.max(0, Number(opts.offset || 0));
  if (opts.itemId) {
    return db
      .prepare('SELECT * FROM stock_movements WHERE item_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?')
      .all(opts.itemId, limit, offset);
  }
  return db.prepare('SELECT * FROM stock_movements ORDER BY created_at DESC LIMIT ? OFFSET ?').all(limit, offset);
}

