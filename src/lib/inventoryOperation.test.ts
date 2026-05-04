import { describe, expect, it } from 'vitest';
import { applyInventoryOperation } from './inventoryOperation';

describe('inventoryOperation', () => {
  it('applies IN operation by increasing stock', () => {
    const result = applyInventoryOperation(
      { id: 'I1', name: 'Oil', stock: 10, store_id: 'STORE-001' },
      { type: 'IN', quantity: 5, note: 'Restock' }
    );

    expect(result.nextItem.stock).toBe(15);
    expect(result.movementType).toBe('IN');
    expect(result.delta).toBe(5);
  });

  it('blocks OUT operation when resulting stock would be negative', () => {
    expect(() =>
      applyInventoryOperation(
        { id: 'I1', name: 'Oil', stock: 2, store_id: 'STORE-001' },
        { type: 'OUT', quantity: 3, note: 'Usage' }
      )
    ).toThrowError('NEGATIVE_STOCK');
  });

  it('requires note for LOSS operation', () => {
    expect(() =>
      applyInventoryOperation(
        { id: 'I1', name: 'Oil', stock: 5, store_id: 'STORE-001' },
        { type: 'LOSS', quantity: 1, note: '' }
      )
    ).toThrowError('LOSS_NOTE_REQUIRED');
  });

  it('applies LOSS operation by reducing stock', () => {
    const result = applyInventoryOperation(
      { id: 'I1', name: 'Oil', stock: 8, store_id: 'STORE-001' },
      { type: 'LOSS', quantity: 2, note: 'Broken bottle' }
    );

    expect(result.nextItem.stock).toBe(6);
    expect(result.movementType).toBe('LOSS');
    expect(result.delta).toBe(-2);
  });

  it('applies OUT operation by reducing stock', () => {
    const result = applyInventoryOperation(
      { id: 'I1', name: 'Oil', stock: 9, store_id: 'STORE-001' },
      { type: 'OUT', quantity: 4, note: 'Cabin usage' }
    );

    expect(result.nextItem.stock).toBe(5);
    expect(result.movementType).toBe('OUT');
    expect(result.delta).toBe(-4);
  });

  it('rejects zero quantity operations', () => {
    expect(() =>
      applyInventoryOperation(
        { id: 'I1', name: 'Oil', stock: 5, store_id: 'STORE-001' },
        { type: 'IN', quantity: 0, note: 'Invalid' }
      )
    ).toThrowError('INVALID_QUANTITY');
  });

  it('returns before and after stock values for readable operation summaries', () => {
    const result = applyInventoryOperation(
      { id: 'I1', name: 'Oil', stock: 9, store_id: 'STORE-001' },
      { type: 'OUT', quantity: 4, note: 'Cabin usage' }
    );

    expect(result.before).toBe(9);
    expect(result.after).toBe(5);
  });
});
