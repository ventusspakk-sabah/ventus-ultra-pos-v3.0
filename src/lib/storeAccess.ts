export function canSwitchStore(role?: string) {
  return role === 'Owner' || role === 'Admin';
}

export function resolveStoreForUser(
  user: { role?: string; store_id?: string } | null | undefined,
  stores: any[],
  fallbackStore: any
) {
  if (user?.store_id) {
    return stores.find((s: any) => s.id === user.store_id) || fallbackStore;
  }
  return fallbackStore;
}

export function resolveStaffStoreAssignment(
  allowCrossStoreAssign: boolean,
  currentStoreId?: string | null,
  selectedStoreId?: string | null
) {
  if (allowCrossStoreAssign && selectedStoreId) return selectedStoreId;
  return currentStoreId || selectedStoreId || null;
}
