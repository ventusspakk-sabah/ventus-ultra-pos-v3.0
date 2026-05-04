export type InventoryMovementType = 'IN' | 'OUT' | 'ADJUST' | 'LOSS' | 'STOCKTAKE_ADJUST' | 'PURCHASE_IN';

export function buildInventoryMovement(
  beforeItem: any,
  afterItem: any,
  currentStore: { id?: string; name?: string } | null | undefined,
  currentUser: { id?: string; name?: string } | null | undefined,
  type: InventoryMovementType,
  note?: string
) {
  const before = Number(beforeItem?.stock || 0);
  const after = Number(afterItem?.stock || 0);

  return {
    id: `MOVE-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    item_id: afterItem?.id || beforeItem?.id || null,
    item_name: afterItem?.name || beforeItem?.name || null,
    type,
    before,
    after,
    delta: after - before,
    note: note || '',
    store_id: currentStore?.id || afterItem?.store_id || beforeItem?.store_id || null,
    store_name: currentStore?.name || null,
    createdAt: new Date().toISOString(),
    createdByUserId: currentUser?.id || 'SYSTEM',
    createdByUserName: currentUser?.name || 'System'
  };
}

export function filterInventoryMovementsByStore(
  movements: any[],
  currentStore: { id?: string } | null | undefined
) {
  if (!currentStore?.id) return movements;
  return movements.filter((movement: any) => movement.store_id === currentStore.id);
}

export function isInventoryMovementNoteValid(type: InventoryMovementType, note?: string) {
  if (type !== 'LOSS') return true;
  return String(note || '').trim().length > 0;
}
