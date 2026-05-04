import { describe, expect, it } from 'vitest';
import { buildRestockAlerts, createRestockPurchaseDraft } from './restockAlert';

describe('restockAlert', () => {
  it('marks zero stock as 緊急 with a recommended quantity', () => {
    const result = buildRestockAlerts(
      [{ id: 'I1', name: 'Oil', sku: 'OIL-001', stock: 0, alertLevel: 5, store_id: 'STORE-001' }],
      { id: 'STORE-001' }
    );

    expect(result.alerts).toHaveLength(1);
    expect(result.alerts[0].severity).toBe('緊急');
    expect(result.alerts[0].recommendedQuantity).toBe(10);
  });

  it('marks low stock as 注意', () => {
    const result = buildRestockAlerts(
      [{ id: 'I1', name: 'Oil', sku: 'OIL-001', stock: 3, alertLevel: 5, store_id: 'STORE-001' }],
      { id: 'STORE-001' }
    );

    expect(result.alerts[0].severity).toBe('注意');
  });

  it('marks near-threshold stock as 觀察', () => {
    const result = buildRestockAlerts(
      [{ id: 'I1', name: 'Oil', sku: 'OIL-001', stock: 7, alertLevel: 5, store_id: 'STORE-001' }],
      { id: 'STORE-001' }
    );

    expect(result.alerts[0].severity).toBe('觀察');
  });

  it('excludes healthy stock from the alert list', () => {
    const result = buildRestockAlerts(
      [{ id: 'I1', name: 'Oil', sku: 'OIL-001', stock: 9, alertLevel: 5, store_id: 'STORE-001' }],
      { id: 'STORE-001' }
    );

    expect(result.alerts).toHaveLength(0);
  });

  it('sorts alerts by severity and then by lower stock first', () => {
    const result = buildRestockAlerts(
      [
        { id: 'I1', name: 'Oil', sku: 'OIL-001', stock: 3, alertLevel: 5, store_id: 'STORE-001' },
        { id: 'I2', name: 'Cream', sku: 'CRM-001', stock: 0, alertLevel: 5, store_id: 'STORE-001' },
        { id: 'I3', name: 'Mask', sku: 'MSK-001', stock: 6, alertLevel: 5, store_id: 'STORE-001' }
      ],
      { id: 'STORE-001' }
    );

    expect(result.alerts.map((row: any) => row.inventoryId)).toEqual(['I2', 'I1', 'I3']);
  });

  it('builds summary counts and total recommended quantity', () => {
    const result = buildRestockAlerts(
      [
        { id: 'I1', name: 'Oil', sku: 'OIL-001', stock: 0, alertLevel: 5, store_id: 'STORE-001' },
        { id: 'I2', name: 'Cream', sku: 'CRM-001', stock: 3, alertLevel: 5, store_id: 'STORE-001' },
        { id: 'I3', name: 'Mask', sku: 'MSK-001', stock: 6, alertLevel: 5, store_id: 'STORE-001' }
      ],
      { id: 'STORE-001' }
    );

    expect(result.summary.urgentCount).toBe(1);
    expect(result.summary.warningCount).toBe(1);
    expect(result.summary.watchCount).toBe(1);
    expect(result.summary.totalRecommendedQuantity).toBe(21);
  });

  it('converts one alert into a purchase draft line', () => {
    const draft = createRestockPurchaseDraft([
      {
        inventoryId: 'I1',
        itemName: 'Oil',
        sku: 'OIL-001',
        recommendedQuantity: 10
      }
    ]);

    expect(draft.lines).toEqual([{ inventoryId: 'I1', orderedQuantity: 10 }]);
  });

  it('blocks draft creation when nothing is selected', () => {
    expect(() => createRestockPurchaseDraft([])).toThrowError('RESTOCK_SELECTION_REQUIRED');
  });

  it('supports quantity overrides before building a purchase draft', () => {
    const draft = createRestockPurchaseDraft([
      {
        inventoryId: 'I1',
        itemName: 'Oil',
        sku: 'OIL-001',
        recommendedQuantity: 10,
        selectedQuantity: 8
      }
    ]);

    expect(draft.lines[0].orderedQuantity).toBe(8);
  });

  it('creates a batch purchase draft from multiple selected alerts', () => {
    const draft = createRestockPurchaseDraft([
      {
        inventoryId: 'I1',
        itemName: 'Oil',
        sku: 'OIL-001',
        recommendedQuantity: 10,
        selectedQuantity: 8
      },
      {
        inventoryId: 'I2',
        itemName: 'Cream',
        sku: 'CRM-001',
        recommendedQuantity: 6,
        selectedQuantity: 6
      }
    ]);

    expect(draft.lines).toEqual([
      { inventoryId: 'I1', orderedQuantity: 8 },
      { inventoryId: 'I2', orderedQuantity: 6 }
    ]);
  });

  it('keeps selected quantity non-negative when building purchase drafts', () => {
    const draft = createRestockPurchaseDraft([
      {
        inventoryId: 'I1',
        itemName: 'Oil',
        sku: 'OIL-001',
        recommendedQuantity: 10,
        selectedQuantity: 0
      }
    ]);

    expect(draft.lines[0].orderedQuantity).toBe(0);
  });
});
