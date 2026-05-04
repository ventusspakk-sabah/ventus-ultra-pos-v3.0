export function buildInventoryAdjustmentDetails(
  beforeItem: any,
  afterItem: any,
  currentStore: { id?: string; name?: string } | null | undefined,
  note?: string
) {
  const before = Number(beforeItem?.stock || 0);
  const after = Number(afterItem?.stock || 0);
  return {
    item_id: afterItem?.id || beforeItem?.id || null,
    item_name: afterItem?.name || beforeItem?.name || null,
    before,
    after,
    delta: after - before,
    alertLevel: afterItem?.alertLevel ?? beforeItem?.alertLevel ?? null,
    note: note || '',
    store_id: currentStore?.id || afterItem?.store_id || beforeItem?.store_id || null,
    store_name: currentStore?.name || null
  };
}

export function filterInventoryLogsByStore(logs: any[], currentStore: { id?: string } | null | undefined) {
  return logs.filter((log: any) => log.action === 'INVENTORY_ADJUST' && (!currentStore?.id || log.details?.store_id === currentStore.id));
}

