export type InventoryOperationType = 'IN' | 'OUT' | 'LOSS';

export function applyInventoryOperation(
  item: any,
  operation: { type: InventoryOperationType; quantity: number; note?: string }
) {
  const quantity = Number(operation.quantity || 0);
  const currentStock = Number(item?.stock || 0);

  if (quantity <= 0) {
    throw new Error('INVALID_QUANTITY');
  }

  if (operation.type === 'LOSS' && !String(operation.note || '').trim()) {
    throw new Error('LOSS_NOTE_REQUIRED');
  }

  const delta = operation.type === 'IN' ? quantity : -quantity;
  const nextStock = currentStock + delta;

  if (nextStock < 0) {
    throw new Error('NEGATIVE_STOCK');
  }

  return {
    nextItem: {
      ...item,
      stock: nextStock
    },
    before: currentStock,
    after: nextStock,
    movementType: operation.type,
    delta,
    note: operation.note || ''
  };
}
