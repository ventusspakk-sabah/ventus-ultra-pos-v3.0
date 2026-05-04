type StoreRef = { id?: string } | null | undefined;
type RestockSeverity = '緊急' | '注意' | '觀察';
const severityRank: Record<RestockSeverity, number> = {
  緊急: 0,
  注意: 1,
  觀察: 2
};

function getSeverity(stock: number, alertLevel: number): RestockSeverity | null {
  if (stock === 0) return '緊急';
  if (stock <= alertLevel) return '注意';
  if (stock <= alertLevel + 2) return '觀察';
  return null;
}

export function buildRestockAlerts(inventory: any[], currentStore: StoreRef) {
  const scopedInventory = inventory.filter(
    (row: any) => !currentStore?.id || row.store_id === currentStore.id
  );

  const alerts = scopedInventory
    .map((row: any) => {
      const stock = Number(row.stock || 0);
      const alertLevel = Number(row.alertLevel || 0);
      const severity = getSeverity(stock, alertLevel);

      if (!severity) return null;

      return {
        inventoryId: row.id,
        itemName: row.name,
        sku: row.sku,
        stock,
        alertLevel,
        severity,
        recommendedQuantity: Math.max(alertLevel * 2 - stock, 0)
      };
    })
    .filter(Boolean)
    .sort((a: any, b: any) => {
      const severityDiff = severityRank[a.severity] - severityRank[b.severity];
      if (severityDiff !== 0) return severityDiff;
      return Number(a.stock || 0) - Number(b.stock || 0);
    });

  return {
    alerts,
    summary: {
      urgentCount: alerts.filter((row: any) => row.severity === '緊急').length,
      warningCount: alerts.filter((row: any) => row.severity === '注意').length,
      watchCount: alerts.filter((row: any) => row.severity === '觀察').length,
      totalRecommendedQuantity: alerts.reduce(
        (sum: number, row: any) => sum + Number(row.recommendedQuantity || 0),
        0
      )
    }
  };
}

export function createRestockPurchaseDraft(selectedAlerts: any[]) {
  if (!selectedAlerts.length) {
    throw new Error('RESTOCK_SELECTION_REQUIRED');
  }

  return {
    supplierId: '',
    note: '補貨預警帶入',
    lines: selectedAlerts.map((row: any) => ({
      inventoryId: row.inventoryId,
      orderedQuantity: Math.max(Number(row.selectedQuantity ?? row.recommendedQuantity ?? 0), 0)
    }))
  };
}
