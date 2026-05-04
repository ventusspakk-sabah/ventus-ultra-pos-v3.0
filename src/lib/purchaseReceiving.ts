export function createSupplier(input: any, store: any) {
  const name = String(input?.name || '').trim();

  if (!name) {
    throw new Error('SUPPLIER_NAME_REQUIRED');
  }

  return {
    id: `supplier-${Date.now()}`,
    name,
    contactName: String(input?.contactName || '').trim(),
    phone: String(input?.phone || '').trim(),
    note: String(input?.note || '').trim(),
    storeId: store?.id || null,
    storeName: store?.name || '',
    createdAt: new Date().toISOString()
  };
}

export function createPurchaseOrder(input: any, store: any, user: any) {
  const items = input?.items || [];

  if (!items.length) {
    throw new Error('PURCHASE_ITEMS_REQUIRED');
  }

  return {
    id: `po-${Date.now()}`,
    orderNumber: `PO-${Date.now()}`,
    storeId: store?.id || null,
    storeName: store?.name || '',
    supplierId: input?.supplier?.id || null,
    supplierName: input?.supplier?.name || '',
    status: 'OPEN',
    note: String(input?.note || '').trim(),
    createdAt: new Date().toISOString(),
    createdByUserId: user?.id || 'SYSTEM',
    createdByUserName: user?.name || 'System',
    items: items.map((item: any) => {
      const orderedQuantity = Number(item.orderedQuantity || 0);

      if (orderedQuantity <= 0) {
        throw new Error('INVALID_ORDER_QUANTITY');
      }

      return {
        inventoryId: item.inventoryId,
        itemName: item.itemName,
        sku: item.sku,
        orderedQuantity,
        receivedQuantity: 0,
        pendingQuantity: orderedQuantity
      };
    })
  };
}

export function applyPurchaseReceipt(order: any, receiptLines: any[], store: any, user: any) {
  const normalizedLines = receiptLines.map((line: any) => ({
    inventoryId: line.inventoryId,
    receivedThisTime: Number(line.receivedThisTime || 0)
  }));

  if (!normalizedLines.some((line: any) => line.receivedThisTime > 0)) {
    throw new Error('EMPTY_RECEIPT');
  }

  const updatedItems = order.items.map((item: any) => {
    const receiptLine = normalizedLines.find((line: any) => line.inventoryId === item.inventoryId);
    const receivedThisTime = Number(receiptLine?.receivedThisTime || 0);

    if (receivedThisTime < 0) {
      throw new Error('INVALID_RECEIPT_QUANTITY');
    }

    const newReceivedQuantity = Number(item.receivedQuantity || 0) + receivedThisTime;

    if (newReceivedQuantity > Number(item.orderedQuantity || 0)) {
      throw new Error('OVER_RECEIPT');
    }

    return {
      ...item,
      receivedQuantity: newReceivedQuantity,
      pendingQuantity: Number(item.orderedQuantity || 0) - newReceivedQuantity
    };
  });

  const status = updatedItems.every((item: any) => Number(item.pendingQuantity || 0) === 0)
    ? 'RECEIVED'
    : updatedItems.some((item: any) => Number(item.receivedQuantity || 0) > 0)
      ? 'PARTIAL'
      : 'OPEN';

  const lines = updatedItems.map((item: any) => {
    const receiptLine = normalizedLines.find((line: any) => line.inventoryId === item.inventoryId);
    const receivedThisTime = Number(receiptLine?.receivedThisTime || 0);

    return {
      inventoryId: item.inventoryId,
      itemName: item.itemName,
      orderedQuantity: item.orderedQuantity,
      previousReceivedQuantity: Number(item.receivedQuantity || 0) - receivedThisTime,
      receivedThisTime,
      newReceivedQuantity: item.receivedQuantity,
      differenceToOrder: item.pendingQuantity
    };
  });

  const activeLines = lines.filter((line: any) => Number(line.receivedThisTime || 0) > 0);

  return {
    updatedOrder: {
      ...order,
      status,
      items: updatedItems
    },
    receipt: {
      id: `receipt-${Date.now()}`,
      purchaseOrderId: order.id,
      storeId: store?.id || null,
      storeName: store?.name || '',
      supplierId: order.supplierId,
      supplierName: order.supplierName,
      receivedAt: new Date().toISOString(),
      receivedByUserId: user?.id || 'SYSTEM',
      receivedByUserName: user?.name || 'System',
      lines,
      summary: {
        activeLineCount: activeLines.length,
        totalReceivedQuantity: activeLines.reduce(
          (sum: number, line: any) => sum + Number(line.receivedThisTime || 0),
          0
        )
      }
    }
  };
}
