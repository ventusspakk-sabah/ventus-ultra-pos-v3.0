function readStoreId(row: any) {
  return row?.storeId ?? row?.store_id ?? null;
}

export function filterOrdersByStore(rows: any[], currentStore: { id?: string } | null | undefined) {
  if (!currentStore?.id) return rows;
  return rows.filter((row: any) => readStoreId(row) === currentStore.id);
}

export function filterStaffByStore(rows: any[], currentStore: { id?: string } | null | undefined) {
  if (!currentStore?.id) return rows;
  return rows.filter((row: any) => readStoreId(row) === currentStore.id);
}

