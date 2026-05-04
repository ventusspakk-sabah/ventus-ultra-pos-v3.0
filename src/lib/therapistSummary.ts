export function buildTherapistSummary(orderHistory: any[], currentUser: { id?: string } | null | undefined, pendingCommission = 0) {
  if (!currentUser?.id) {
    return { todayOrders: 0, todaySales: 0, pendingCommission };
  }

  const today = new Date().toDateString();
  const ownTodayOrders = orderHistory.filter((order: any) => {
    if (order.status === 'voided') return false;
    if (new Date(order.timestamp).toDateString() !== today) return false;
    return (order.items || []).some((item: any) =>
      (item.assignedStaff || []).some((assigned: any) => assigned.staffId === currentUser.id)
    );
  });

  return {
    todayOrders: ownTodayOrders.length,
    todaySales: ownTodayOrders.reduce((sum: number, order: any) => sum + Number(order.grandTotal || 0), 0),
    pendingCommission
  };
}

