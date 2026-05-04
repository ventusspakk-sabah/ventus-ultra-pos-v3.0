import { describe, expect, it } from 'vitest';
import {
  buildInventoryMovement,
  filterInventoryMovementsByStore,
  isInventoryMovementNoteValid
} from './inventoryMovement';

describe('inventoryMovement', () => {
  it('creates an IN movement for initial stock', () => {
    const movement = buildInventoryMovement(
      null,
      { id: 'I1', name: 'Oil', stock: 12, store_id: 'STORE-001' },
      { id: 'STORE-001', name: 'Ventus KL HQ' },
      { id: 'EMP-1', name: 'Manager' },
      'IN',
      'Initial stock'
    );

    expect(movement.type).toBe('IN');
    expect(movement.before).toBe(0);
    expect(movement.after).toBe(12);
    expect(movement.delta).toBe(12);
    expect(movement.store_id).toBe('STORE-001');
  });

  it('filters movements by current store', () => {
    const movements = [
      { id: 'M1', type: 'IN', store_id: 'STORE-001' },
      { id: 'M2', type: 'OUT', store_id: 'STORE-002' }
    ];

    expect(filterInventoryMovementsByStore(movements, { id: 'STORE-001' }).map((m: any) => m.id)).toEqual(['M1']);
  });

  it('creates LOSS movement with negative delta', () => {
    const movement = buildInventoryMovement(
      { id: 'I1', name: 'Oil', stock: 10, store_id: 'STORE-001' },
      { id: 'I1', name: 'Oil', stock: 7, store_id: 'STORE-001' },
      { id: 'STORE-001', name: 'Ventus KL HQ' },
      { id: 'EMP-1', name: 'Manager' },
      'LOSS',
      'Damaged bottle'
    );

    expect(movement.type).toBe('LOSS');
    expect(movement.delta).toBe(-3);
    expect(movement.note).toBe('Damaged bottle');
  });

  it('creates OUT movement when stock decreases', () => {
    const movement = buildInventoryMovement(
      { id: 'I1', name: 'Oil', stock: 10, store_id: 'STORE-001' },
      { id: 'I1', name: 'Oil', stock: 6, store_id: 'STORE-001' },
      { id: 'STORE-001', name: 'Ventus KL HQ' },
      { id: 'EMP-1', name: 'Manager' },
      'OUT',
      'Used in service'
    );

    expect(movement.type).toBe('OUT');
    expect(movement.before).toBe(10);
    expect(movement.after).toBe(6);
    expect(movement.delta).toBe(-4);
  });

  it('keeps only current store movements in recent history', () => {
    const movements = [
      { id: 'M1', type: 'IN', store_id: 'STORE-001', item_name: 'Oil' },
      { id: 'M2', type: 'LOSS', store_id: 'STORE-002', item_name: 'Towel' }
    ];

    const filtered = filterInventoryMovementsByStore(movements, { id: 'STORE-002' });
    expect(filtered.map((m: any) => m.id)).toEqual(['M2']);
  });

  it('supports LOSS movement with required note in UI flow assumptions', () => {
    const movement = buildInventoryMovement(
      { id: 'I1', name: 'Oil', stock: 8, store_id: 'STORE-001' },
      { id: 'I1', name: 'Oil', stock: 7, store_id: 'STORE-001' },
      { id: 'STORE-001', name: 'Ventus KL HQ' },
      { id: 'EMP-1', name: 'Manager' },
      'LOSS',
      'Broken cap'
    );

    expect(movement.type).toBe('LOSS');
    expect(movement.note).toBe('Broken cap');
  });

  it('requires a note for LOSS movement validation', () => {
    expect(isInventoryMovementNoteValid('LOSS', '')).toBe(false);
    expect(isInventoryMovementNoteValid('LOSS', 'Broken cap')).toBe(true);
    expect(isInventoryMovementNoteValid('ADJUST', '')).toBe(true);
  });
});
