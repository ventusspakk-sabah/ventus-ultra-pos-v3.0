import { describe, expect, it } from 'vitest';
import {
  createLayoutElement,
  ensureRoomLayoutDefaults,
  filterLayoutElementsByStore
} from './roomLayout';

describe('roomLayout', () => {
  it('fills room layout defaults for category, capacity, color and shape', () => {
    const room = ensureRoomLayoutDefaults({ id: 'R1', name: 'Room 01', store_id: 'STORE-001' });
    expect(room.category).toBe('單人房');
    expect(room.capacity).toBe(1);
    expect(room.color).toBe('violet');
    expect(room.shape).toBe('rounded');
  });

  it('creates a layout element for the given store', () => {
    const element = createLayoutElement('STORE-001', 'BED');
    expect(element.store_id).toBe('STORE-001');
    expect(element.type).toBe('BED');
  });

  it('filters layout elements by current store', () => {
    const rows = [
      { id: 'E1', store_id: 'STORE-001', type: 'BED' },
      { id: 'E2', store_id: 'STORE-002', type: 'SOFA' }
    ];
    expect(filterLayoutElementsByStore(rows, { id: 'STORE-001' })).toHaveLength(1);
  });

  it('creates readable labels for known furniture types', () => {
    expect(createLayoutElement('STORE-001', 'BED').label).toBe('床');
    expect(createLayoutElement('STORE-001', 'SOFA').label).toBe('沙發');
    expect(createLayoutElement('STORE-001', 'COUNTER').label).toBe('柜台');
  });

  it('assigns default layout coordinates to rooms', () => {
    const room = ensureRoomLayoutDefaults({ id: 'R1', store_id: 'STORE-001' });
    expect(room.layoutX).toBe(40);
    expect(room.layoutY).toBe(40);
  });
});
