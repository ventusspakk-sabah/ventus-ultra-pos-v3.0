import { describe, expect, it } from 'vitest';
import { buildInventoryMovement } from './inventoryMovement';
import { applyPurchaseReceipt, createPurchaseOrder, createSupplier } from './purchaseReceiving';

describe('purchaseReceiving', () => {
  it('creates a supplier for the current store', () => {
    const supplier = createSupplier(
      { name: 'Aroma Supply', contactName: 'May', phone: '012-2222222', note: '本地精油供應' },
      { id: 'STORE-001', name: 'KL' }
    );

    expect(supplier.name).toBe('Aroma Supply');
    expect(supplier.storeId).toBe('STORE-001');
    expect(supplier.contactName).toBe('May');
  });

  it('creates an OPEN purchase order with pending quantities', () => {
    const order = createPurchaseOrder(
      {
        supplier: { id: 'SUP-1', name: 'Aroma Supply' },
        note: '每週補貨',
        items: [{ inventoryId: 'I1', itemName: 'Oil', sku: 'OIL-001', orderedQuantity: 12 }]
      },
      { id: 'STORE-001', name: 'KL' },
      { id: 'U1', name: 'Manager' }
    );

    expect(order.status).toBe('OPEN');
    expect(order.storeId).toBe('STORE-001');
    expect(order.items[0].receivedQuantity).toBe(0);
    expect(order.items[0].pendingQuantity).toBe(12);
  });

  it('marks an order as PARTIAL when only some quantities are received', () => {
    const order = createPurchaseOrder(
      {
        supplier: { id: 'SUP-1', name: 'Aroma Supply' },
        items: [{ inventoryId: 'I1', itemName: 'Oil', sku: 'OIL-001', orderedQuantity: 12 }]
      },
      { id: 'STORE-001', name: 'KL' },
      { id: 'U1', name: 'Manager' }
    );

    const result = applyPurchaseReceipt(
      order,
      [{ inventoryId: 'I1', receivedThisTime: 5 }],
      { id: 'STORE-001', name: 'KL' },
      { id: 'U1', name: 'Manager' }
    );

    expect(result.updatedOrder.status).toBe('PARTIAL');
    expect(result.updatedOrder.items[0].receivedQuantity).toBe(5);
    expect(result.updatedOrder.items[0].pendingQuantity).toBe(7);
  });

  it('marks an order as RECEIVED when all quantities arrive', () => {
    const order = createPurchaseOrder(
      {
        supplier: { id: 'SUP-1', name: 'Aroma Supply' },
        items: [{ inventoryId: 'I1', itemName: 'Oil', sku: 'OIL-001', orderedQuantity: 12 }]
      },
      { id: 'STORE-001', name: 'KL' },
      { id: 'U1', name: 'Manager' }
    );

    const result = applyPurchaseReceipt(
      order,
      [{ inventoryId: 'I1', receivedThisTime: 12 }],
      { id: 'STORE-001', name: 'KL' },
      { id: 'U1', name: 'Manager' }
    );

    expect(result.updatedOrder.status).toBe('RECEIVED');
    expect(result.updatedOrder.items[0].pendingQuantity).toBe(0);
  });

  it('blocks over-receipt', () => {
    const order = createPurchaseOrder(
      {
        supplier: { id: 'SUP-1', name: 'Aroma Supply' },
        items: [{ inventoryId: 'I1', itemName: 'Oil', sku: 'OIL-001', orderedQuantity: 12 }]
      },
      { id: 'STORE-001', name: 'KL' },
      { id: 'U1', name: 'Manager' }
    );

    expect(() =>
      applyPurchaseReceipt(
        order,
        [{ inventoryId: 'I1', receivedThisTime: 13 }],
        { id: 'STORE-001', name: 'KL' },
        { id: 'U1', name: 'Manager' }
      )
    ).toThrowError('OVER_RECEIPT');
  });

  it('blocks a supplier without a name', () => {
    expect(() =>
      createSupplier(
        { name: '   ', contactName: 'May', phone: '012-2222222' },
        { id: 'STORE-001', name: 'KL' }
      )
    ).toThrowError('SUPPLIER_NAME_REQUIRED');
  });

  it('blocks an empty purchase order', () => {
    expect(() =>
      createPurchaseOrder(
        {
          supplier: { id: 'SUP-1', name: 'Aroma Supply' },
          items: []
        },
        { id: 'STORE-001', name: 'KL' },
        { id: 'U1', name: 'Manager' }
      )
    ).toThrowError('PURCHASE_ITEMS_REQUIRED');
  });

  it('blocks invalid ordered quantities', () => {
    expect(() =>
      createPurchaseOrder(
        {
          supplier: { id: 'SUP-1', name: 'Aroma Supply' },
          items: [{ inventoryId: 'I1', itemName: 'Oil', sku: 'OIL-001', orderedQuantity: 0 }]
        },
        { id: 'STORE-001', name: 'KL' },
        { id: 'U1', name: 'Manager' }
      )
    ).toThrowError('INVALID_ORDER_QUANTITY');
  });

  it('supports PURCHASE_IN movement records', () => {
    const movement = buildInventoryMovement(
      { id: 'I1', name: 'Oil', stock: 10, store_id: 'STORE-001' },
      { id: 'I1', name: 'Oil', stock: 15, store_id: 'STORE-001' },
      { id: 'STORE-001', name: 'KL' },
      { id: 'U1', name: 'Manager' },
      'PURCHASE_IN',
      '採購入庫：PO-001'
    );

    expect(movement.type).toBe('PURCHASE_IN');
    expect(movement.delta).toBe(5);
  });

  it('creates supplier and purchase order records that can be persisted', () => {
    const supplier = createSupplier(
      { name: 'Aroma Supply', contactName: 'May', phone: '012-2222222', note: '本地精油供應' },
      { id: 'STORE-001', name: 'KL' }
    );

    const order = createPurchaseOrder(
      {
        supplier,
        note: '每週補貨',
        items: [{ inventoryId: 'I1', itemName: 'Oil', sku: 'OIL-001', orderedQuantity: 12 }]
      },
      { id: 'STORE-001', name: 'KL' },
      { id: 'U1', name: 'Manager' }
    );

    expect(order.supplierId).toBe(supplier.id);
    expect(order.items).toHaveLength(1);
  });

  it('generates receipt lines for received quantities only', () => {
    const order = createPurchaseOrder(
      {
        supplier: { id: 'SUP-1', name: 'Aroma Supply' },
        items: [
          { inventoryId: 'I1', itemName: 'Oil', sku: 'OIL-001', orderedQuantity: 12 },
          { inventoryId: 'I2', itemName: 'Cream', sku: 'CRM-001', orderedQuantity: 5 }
        ]
      },
      { id: 'STORE-001', name: 'KL' },
      { id: 'U1', name: 'Manager' }
    );

    const result = applyPurchaseReceipt(
      order,
      [
        { inventoryId: 'I1', receivedThisTime: 4 },
        { inventoryId: 'I2', receivedThisTime: 0 }
      ],
      { id: 'STORE-001', name: 'KL' },
      { id: 'U1', name: 'Manager' }
    );

    const activeLines = result.receipt.lines.filter((line: any) => line.receivedThisTime > 0);
    expect(activeLines).toHaveLength(1);
    expect(activeLines[0].inventoryId).toBe('I1');
  });

  it('returns receipt summary for active received lines and total quantity', () => {
    const order = createPurchaseOrder(
      {
        supplier: { id: 'SUP-1', name: 'Aroma Supply' },
        items: [
          { inventoryId: 'I1', itemName: 'Oil', sku: 'OIL-001', orderedQuantity: 12 },
          { inventoryId: 'I2', itemName: 'Cream', sku: 'CRM-001', orderedQuantity: 5 }
        ]
      },
      { id: 'STORE-001', name: 'KL' },
      { id: 'U1', name: 'Manager' }
    );

    const result = applyPurchaseReceipt(
      order,
      [
        { inventoryId: 'I1', receivedThisTime: 4 },
        { inventoryId: 'I2', receivedThisTime: 0 }
      ],
      { id: 'STORE-001', name: 'KL' },
      { id: 'U1', name: 'Manager' }
    );

    expect(result.receipt.summary.activeLineCount).toBe(1);
    expect(result.receipt.summary.totalReceivedQuantity).toBe(4);
  });
});
