import { describe, expect, it } from 'vitest';
import Database from 'better-sqlite3';
import { ensureStockTables, upsertInventoryItem, adjustStock, recordSaleFromReceipt, recordRefundFromReceipt } from './stockService';

describe('stockService', () => {
  it('adjustStock 應更新庫存並寫入 movement', () => {
    const db = new Database(':memory:');
    ensureStockTables(db as any);
    upsertInventoryItem(db as any, { id: 'I1', name: 'Oil', sku: 'SKU1', stock: 10 });
    const updated = adjustStock(db as any, { item_id: 'I1', qty_delta: -2, note: 'break' });
    expect(updated.stock).toBe(8);
    const mv = db.prepare('SELECT * FROM stock_movements WHERE item_id = ?').all('I1') as any[];
    expect(mv).toHaveLength(1);
    expect(mv[0].type).toBe('adjust');
  });

  it('recordSaleFromReceipt / recordRefundFromReceipt 應對零售項目扣回庫存', () => {
    const db = new Database(':memory:');
    ensureStockTables(db as any);
    upsertInventoryItem(db as any, { id: 'P1', name: 'Retail', stock: 5 });

    recordSaleFromReceipt(db as any, {
      receipt_id: 'r1',
      items: [{ id: 'P1', name: 'Retail', cat: '零售', qty: 2, price: 10 }]
    });
    let item = db.prepare('SELECT * FROM inventory_items WHERE id = ?').get('P1') as any;
    expect(item.stock).toBe(3);

    recordRefundFromReceipt(db as any, {
      receipt_id: 'r1',
      items: [{ id: 'P1', name: 'Retail', cat: '零售', qty: 2, price: 10 }]
    });
    item = db.prepare('SELECT * FROM inventory_items WHERE id = ?').get('P1') as any;
    expect(item.stock).toBe(5);
  });
});

