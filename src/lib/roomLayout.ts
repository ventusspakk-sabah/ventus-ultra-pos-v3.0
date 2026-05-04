type StoreRef = { id?: string } | null | undefined;

export const ROOM_CATEGORY_OPTIONS = ['單人房', '雙人房', 'VIP 房', '足療區', '接待區', '休息區'];
export const ROOM_COLOR_OPTIONS = ['violet', 'amber', 'emerald', 'sky', 'rose', 'slate'];
export const ROOM_SHAPE_OPTIONS = ['rounded', 'square', 'pill'];
export const LAYOUT_ELEMENT_TYPES = ['BED', 'SOFA', 'COUNTER'] as const;

const elementLabels: Record<string, string> = {
  BED: '床',
  SOFA: '沙發',
  COUNTER: '柜台'
};

export function ensureRoomLayoutDefaults(room: any) {
  return {
    ...room,
    category: room?.category || '單人房',
    capacity: Number(room?.capacity || 1),
    color: room?.color || 'violet',
    shape: room?.shape || 'rounded',
    layoutX: Number(room?.layoutX || 40),
    layoutY: Number(room?.layoutY || 40)
  };
}

export function createLayoutElement(storeId: string, type: string) {
  return {
    id: `LAYOUT-${type}-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    store_id: storeId,
    type,
    label: elementLabels[type] || type,
    x: 80,
    y: 80,
    color: 'slate'
  };
}

export function filterLayoutElementsByStore(rows: any[], currentStore: StoreRef) {
  return (rows || []).filter((row: any) => !currentStore?.id || row.store_id === currentStore.id);
}
