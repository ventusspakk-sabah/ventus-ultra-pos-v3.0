import { describe, expect, it } from 'vitest';
import { attachDefaultStoreId, filterRowsByStore } from './storeFacilityScope';

describe('storeFacilityScope', () => {
  it('應把沒有 store_id 的舊資料補到預設門店', () => {
    const rows = [{ id: 'R1', name: 'Room 01' }, { id: 'R2', name: 'Room 02', store_id: 'STORE-002' }];
    const next = attachDefaultStoreId(rows as any[], 'STORE-001');
    expect(next[0].store_id).toBe('STORE-001');
    expect(next[1].store_id).toBe('STORE-002');
  });

  it('應只保留屬於當前門店的房間或庫存', () => {
    const rows = [
      { id: 'I1', store_id: 'STORE-001' },
      { id: 'I2', store_id: 'STORE-002' },
      { id: 'I3', storeId: 'STORE-001' }
    ];
    const scoped = filterRowsByStore(rows as any[], { id: 'STORE-001' } as any);
    expect(scoped.map((x: any) => x.id)).toEqual(['I1', 'I3']);
  });
});

