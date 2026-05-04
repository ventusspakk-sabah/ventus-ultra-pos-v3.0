function buildStocktakeSummary(items: any[]) {
  const countedCount = items.filter(
    (item: any) => item.countedQuantity !== null && item.countedQuantity !== undefined
  ).length;
  const pendingCount = items.length - countedCount;
  const differenceCount = items.filter((item: any) => Number(item.difference || 0) !== 0).length;

  return {
    countedCount,
    pendingCount,
    differenceCount
  };
}

export function createStocktakeDraft(name: string, store: any, inventory: any[]) {
  const storeItems = inventory.filter((item: any) => item.store_id === store?.id);
  const items = storeItems.map((item: any) => ({
    inventoryId: item.id,
    itemName: item.name,
    systemQuantity: Number(item.stock || 0),
    countedQuantity: null,
    difference: null
  }));

  return {
    id: `stocktake-${Date.now()}`,
    name,
    storeId: store?.id || null,
    storeName: store?.name || '',
    status: 'DRAFT',
    createdAt: new Date().toISOString(),
    items,
    summary: buildStocktakeSummary(items)
  };
}

export function applyCountedQuantity(stocktake: any, inventoryId: string, countedQuantity: number | null | undefined) {
  const items = stocktake.items.map((item: any) =>
    item.inventoryId === inventoryId
      ? {
          ...item,
          countedQuantity: countedQuantity === null || countedQuantity === undefined || Number.isNaN(countedQuantity)
            ? null
            : countedQuantity,
          difference:
            countedQuantity === null || countedQuantity === undefined || Number.isNaN(countedQuantity)
              ? null
              : countedQuantity - Number(item.systemQuantity || 0)
        }
      : item
  );

  return {
    ...stocktake,
    items,
    summary: buildStocktakeSummary(items)
  };
}

export function validateStocktakeCompletion(stocktake: any) {
  const hasMissing = stocktake.items.some(
    (item: any) => item.countedQuantity === null || item.countedQuantity === undefined
  );
  if (hasMissing) throw new Error('STOCKTAKE_INCOMPLETE');
  return true;
}

export function finalizeStocktake(stocktake: any) {
  validateStocktakeCompletion(stocktake);
  const adjustments = stocktake.items
    .filter((item: any) => Number(item.difference || 0) !== 0)
    .map((item: any) => ({
      inventoryId: item.inventoryId,
      itemName: item.itemName,
      systemQuantity: item.systemQuantity,
      countedQuantity: item.countedQuantity,
      difference: item.difference
    }));

  return {
    completedStocktake: {
      ...stocktake,
      status: 'COMPLETED',
      completedAt: new Date().toISOString(),
      summary: buildStocktakeSummary(stocktake.items)
    },
    adjustments
  };
}
