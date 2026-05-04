import { describe, expect, it } from 'vitest';
import { filterOrdersByStore, filterStaffByStore } from './storeScope';

describe('storeScope', () => {
  it('應只保留屬於 current store 的訂單', () => {
    const orders = [
      { id: 'O1', storeId: 'STORE-001' },
      { id: 'O2', store_id: 'STORE-002' },
      { id: 'O3', storeId: 'STORE-001' }
    ];

    const scoped = filterOrdersByStore(orders as any[], { id: 'STORE-001' } as any);
    expect(scoped.map((x: any) => x.id)).toEqual(['O1', 'O3']);
  });

  it('應只保留屬於 current store 的員工', () => {
    const staff = [
      { id: 'EMP-1', store_id: 'STORE-001' },
      { id: 'EMP-2', store_id: 'STORE-002' },
      { id: 'EMP-3', store_id: 'STORE-001' }
    ];

    const scoped = filterStaffByStore(staff as any[], { id: 'STORE-002' } as any);
    expect(scoped.map((x: any) => x.id)).toEqual(['EMP-2']);
  });

  it('未指定 current store 時應回傳原資料', () => {
    const orders = [{ id: 'O1' }, { id: 'O2' }];
    expect(filterOrdersByStore(orders as any[], null as any)).toHaveLength(2);
  });
});

