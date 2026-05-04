import { describe, expect, it } from 'vitest';
import { buildInventoryAdjustmentDetails, filterInventoryLogsByStore } from './inventoryLog';

describe('inventoryLog', () => {
  it('新增庫存項目時應建立初始調整記錄', () => {
    const details = buildInventoryAdjustmentDetails(
      null,
      { id: 'I1', name: 'Oil', stock: 12, alertLevel: 3 },
      { id: 'STORE-001', name: 'Ventus KL HQ' } as any,
      'Initial stock'
    );
    expect(details.delta).toBe(12);
    expect(details.after).toBe(12);
    expect(details.store_id).toBe('STORE-001');
  });

  it('調整庫存時應計算 before / after / delta', () => {
    const details = buildInventoryAdjustmentDetails(
      { id: 'I1', name: 'Oil', stock: 10, alertLevel: 3 },
      { id: 'I1', name: 'Oil', stock: 6, alertLevel: 3 },
      { id: 'STORE-001', name: 'Ventus KL HQ' } as any,
      'Usage'
    );
    expect(details.before).toBe(10);
    expect(details.after).toBe(6);
    expect(details.delta).toBe(-4);
    expect(details.note).toBe('Usage');
  });

  it('應只保留當前門店的庫存調整記錄', () => {
    const logs = [
      { action: 'INVENTORY_ADJUST', details: { store_id: 'STORE-001' } },
      { action: 'INVENTORY_ADJUST', details: { store_id: 'STORE-002' } },
      { action: 'SHIFT_OPEN', details: { store_id: 'STORE-001' } }
    ];
    const filtered = filterInventoryLogsByStore(logs as any[], { id: 'STORE-001' } as any);
    expect(filtered).toHaveLength(1);
  });
});

