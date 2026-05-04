function readStoreId(row: any) {
  return row?.store_id ?? row?.storeId ?? null;
}

export function attachDefaultStoreId(rows: any[], defaultStoreId?: string | null) {
  if (!defaultStoreId) return rows;
  return rows.map((row: any) => (readStoreId(row) ? row : { ...row, store_id: defaultStoreId }));
}

export function filterRowsByStore(rows: any[], currentStore: { id?: string } | null | undefined) {
  if (!currentStore?.id) return rows;
  return rows.filter((row: any) => readStoreId(row) === currentStore.id);
}

