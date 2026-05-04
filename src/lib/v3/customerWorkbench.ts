export function buildCustomerWorkbench(snapshot: any) {
  const customers = snapshot.customers || [];
  const orderHistory = snapshot.orderHistory || [];
  const now = Date.now();

  const topCustomers = [...customers]
    .map((customer: any) => ({
      ...customer,
      spend: orderHistory
        .filter((order: any) => order.customerId === customer.id)
        .reduce((sum: number, order: any) => sum + Number(order.grandTotal || order.total || 0), 0)
    }))
    .sort((left: any, right: any) => right.spend - left.spend);

  return {
    totalCustomers: customers.length,
    vipCustomers: customers.filter((customer: any) => customer.type === 'VIP' || String(customer.level || '').toLowerCase() === 'gold').length,
    recentCustomers: customers.filter((customer: any) => customer.created_at && new Date(customer.created_at).getTime() >= now - 30 * 24 * 60 * 60 * 1000).length,
    walletTotal: customers.reduce((sum: number, customer: any) => sum + Number(customer.balance || 0), 0),
    topCustomers: topCustomers.slice(0, 5)
  };
}
