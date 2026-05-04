export function appointmentToPendingOrder(appt: any) {
  const totalPax = parseInt(appt.pax || '1');
  const paxM = parseInt(appt.paxM || String(totalPax));
  const paxF = parseInt(appt.paxF || '0');
  return {
    id: `ORD-APPT-${Date.now()}`,
    orderNumber: `ORD-${new Date().toISOString().split('T')[0].replace(/-/g, '')}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
    customerName: appt.name,
    pax: { total: totalPax, m: paxM, f: paxF },
    items: [],
    subtotal: 0,
    tax: 0,
    grandTotal: 0,
    total: 0,
    status: 'pending_room',
    createdAt: new Date().toISOString(),
    store_id: appt.store_id ?? appt.storeId ?? null
  };
}
