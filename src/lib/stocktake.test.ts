import { describe, expect, it } from 'vitest';
import {
  applyCountedQuantity,
  createStocktakeDraft,
  finalizeStocktake,
  validateStocktakeCompletion
} from './stocktake';

describe('stocktake', () => {
  it('creates a stocktake draft from current store inventory', () => {
    const draft = createStocktakeDraft(
      '月度盤點',
      { id: 'STORE-001', name: 'KL' },
      [
        { id: 'I1', name: 'Oil', stock: 10, store_id: 'STORE-001' },
        { id: 'I2', name: 'Cream', stock: 5, store_id: 'STORE-002' }
      ]
    );

    expect(draft.name).toBe('月度盤點');
    expect(draft.storeId).toBe('STORE-001');
    expect(draft.items).toHaveLength(1);
    expect(draft.items[0].systemQuantity).toBe(10);
    expect(draft.status).toBe('DRAFT');
  });

  it('computes stocktake difference from counted quantity', () => {
    const draft = createStocktakeDraft(
      '月度盤點',
      { id: 'STORE-001', name: 'KL' },
      [{ id: 'I1', name: 'Oil', stock: 10, store_id: 'STORE-001' }]
    );

    const updated = applyCountedQuantity(draft, 'I1', 8);
    expect(updated.items[0].countedQuantity).toBe(8);
    expect(updated.items[0].difference).toBe(-2);
  });

  it('does not allow completion when any counted quantity is missing', () => {
    const draft = createStocktakeDraft(
      '月度盤點',
      { id: 'STORE-001', name: 'KL' },
      [{ id: 'I1', name: 'Oil', stock: 10, store_id: 'STORE-001' }]
    );

    expect(() => validateStocktakeCompletion(draft)).toThrowError('STOCKTAKE_INCOMPLETE');
  });

  it('produces inventory adjustments from stocktake differences', () => {
    const draft = applyCountedQuantity(
      createStocktakeDraft(
        '月度盤點',
        { id: 'STORE-001', name: 'KL' },
        [{ id: 'I1', name: 'Oil', stock: 10, store_id: 'STORE-001' }]
      ),
      'I1',
      8
    );

    const result = finalizeStocktake(draft);
    expect(result.completedStocktake.status).toBe('COMPLETED');
    expect(result.adjustments[0].inventoryId).toBe('I1');
    expect(result.adjustments[0].difference).toBe(-2);
  });

  it('allows zero difference without creating adjustment rows', () => {
    const draft = applyCountedQuantity(
      createStocktakeDraft(
        '月度盤點',
        { id: 'STORE-001', name: 'KL' },
        [{ id: 'I1', name: 'Oil', stock: 10, store_id: 'STORE-001' }]
      ),
      'I1',
      10
    );

    const result = finalizeStocktake(draft);
    expect(result.adjustments).toHaveLength(0);
  });

  it('requires all stocktake items to be counted before completion', () => {
    const draft = createStocktakeDraft(
      '月度盤點',
      { id: 'STORE-001', name: 'KL' },
      [
        { id: 'I1', name: 'Oil', stock: 10, store_id: 'STORE-001' },
        { id: 'I2', name: 'Cream', stock: 5, store_id: 'STORE-001' }
      ]
    );

    const partiallyCounted = applyCountedQuantity(draft, 'I1', 9);
    expect(() => finalizeStocktake(partiallyCounted)).toThrowError('STOCKTAKE_INCOMPLETE');
  });

  it('tracks counted and pending item counts for stocktake progress', () => {
    const draft = createStocktakeDraft(
      '月度盤點',
      { id: 'STORE-001', name: 'KL' },
      [
        { id: 'I1', name: 'Oil', stock: 10, store_id: 'STORE-001' },
        { id: 'I2', name: 'Cream', stock: 5, store_id: 'STORE-001' }
      ]
    );

    const updated = applyCountedQuantity(draft, 'I1', 10);
    expect(updated.summary.countedCount).toBe(1);
    expect(updated.summary.pendingCount).toBe(1);
  });
});
