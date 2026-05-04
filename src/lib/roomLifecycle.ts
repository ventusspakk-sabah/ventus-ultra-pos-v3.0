export function canAssignOrderToRoom(room: { status?: string; [key: string]: unknown }, order: { status?: string } | null | undefined) {
  if (room.status !== 'VACANT') {
    return { ok: false, reason: '所選房間目前不可派單' };
  }

  if (!order || order.status !== 'pending_room') {
    return { ok: false, reason: '只有候位單可以派房' };
  }

  return { ok: true as const };
}

export function canDeleteRoom(room: { status?: string; currentOrderId?: string | null; [key: string]: unknown }) {
  if (room.status === 'OCCUPIED') {
    return { ok: false, reason: '房間仍在使用中，不能刪除' };
  }

  if (room.currentOrderId) {
    return { ok: false, reason: '房間仍綁定訂單，不能刪除' };
  }

  return { ok: true as const };
}
