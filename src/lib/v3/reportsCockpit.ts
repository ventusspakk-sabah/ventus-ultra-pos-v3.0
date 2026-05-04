export function buildReportsCockpit(snapshot: any) {
  const storeHome = snapshot.storeHome || {};
  const ownerHome = snapshot.ownerHome || {};
  const topStore = ownerHome.storeRankings?.[0] || null;

  return {
    heroRevenue: `RM ${Number(storeHome.summary?.todayRevenue || 0).toFixed(2)}`,
    todayAppointments: Number(storeHome.summary?.todayAppointments || 0),
    inProgressServices: Number(storeHome.summary?.inProgressServices || 0),
    completedOrders: Number(storeHome.summary?.completedOrders || 0),
    attentionCount: Number(storeHome.alerts?.totalAttentionItems || 0),
    health: storeHome.health || '順暢',
    roomStatus: storeHome.roomStatus || { vacant: 0, occupied: 0, cleaning: 0 },
    alerts: storeHome.alerts || {},
    topStore
  };
}
