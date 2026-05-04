export function buildOwnerBusinessHome(
  stores: any[],
  appointments: any[],
  orderHistory: any[],
  rooms: any[],
  staff: any[],
  inventory: any[]
) {
  void staff;

  const storeRankings = stores
    .map((store: any) => {
      const storeOrders = orderHistory.filter((row: any) => row.store_id === store.id && row.status === 'completed');

      return {
        storeId: store.id,
        storeName: store.name,
        revenue: storeOrders.reduce((sum: number, row: any) => sum + Number(row.grandTotal || row.total || 0), 0),
        completedOrders: storeOrders.length,
        appointments: appointments.filter((row: any) => row.store_id === store.id).length
      };
    })
    .sort((left: any, right: any) => right.revenue - left.revenue);

  const storeRisks = stores.map((store: any) => {
    const storeAppointments = appointments.filter((row: any) => row.store_id === store.id);
    const storeRooms = rooms.filter((row: any) => row.store_id === store.id);
    const storeInventory = inventory.filter((row: any) => row.store_id === store.id);

    return {
      storeId: store.id,
      storeName: store.name,
      conflictedAppointments: storeAppointments.filter((row: any) => Array.isArray(row.conflicts) && row.conflicts.length > 0).length,
      unassignedAppointments: storeAppointments.filter((row: any) => !row.assignedStaffId).length,
      lowStockItems: storeInventory.filter((row: any) => Number(row.stock || 0) <= Number(row.alertLevel || 0)).length,
      lowVacancy: storeRooms.filter((row: any) => row.status === 'VACANT').length === 0
    };
  });

  const storeHealth = storeRisks.map((risk: any) => ({
    storeId: risk.storeId,
    storeName: risk.storeName,
    health:
      risk.conflictedAppointments > 0 || risk.unassignedAppointments > 0
        ? '擁擠'
        : risk.lowStockItems > 0 || risk.lowVacancy
          ? '注意'
          : '順暢'
  }));

  return {
    summary: {
      totalRevenue: orderHistory
        .filter((row: any) => row.status === 'completed')
        .reduce((sum: number, row: any) => sum + Number(row.grandTotal || row.total || 0), 0),
      totalAppointments: appointments.length,
      completedOrders: orderHistory.filter((row: any) => row.status === 'completed').length,
      inProgressServices: orderHistory.filter((row: any) => row.status === 'in_progress').length,
      totalRiskCount: storeRisks.reduce(
        (sum: number, risk: any) =>
          sum +
          Number(risk.conflictedAppointments || 0) +
          Number(risk.unassignedAppointments || 0) +
          Number(risk.lowStockItems || 0) +
          (risk.lowVacancy ? 1 : 0),
        0
      )
    },
    storeRankings,
    storeRisks,
    storeHealth
  };
}
