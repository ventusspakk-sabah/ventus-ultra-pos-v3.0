export function buildPosWorkbench(snapshot: any) {
  const cart = snapshot.cart || [];
  const itemCount = cart.reduce((sum: number, row: any) => sum + Number(row.qty || 0), 0);
  const serviceQty = cart
    .filter((row: any) => row.type === 'service')
    .reduce((sum: number, row: any) => sum + Number(row.qty || 0), 0);
  const guestCount = Number(snapshot.paxM || 0) + Number(snapshot.paxF || 0);
  const isHeadcountBalanced = guestCount === serviceQty;
  const hasItems = cart.length > 0;
  const isShiftOpen = Boolean(snapshot.isShiftOpen);
  const reasons: string[] = [];

  if (!isShiftOpen) {
    reasons.push('未開班');
  }
  if (!isHeadcountBalanced) {
    reasons.push('人頭未配平');
  }
  if (!hasItems) {
    reasons.push('尚未選擇項目');
  }

  return {
    itemCount,
    serviceQty,
    guestCount,
    customerName: snapshot.selectedCustomer?.name || 'Walk-in',
    totalWithTax: Number(snapshot.totalWithTax || 0),
    isHeadcountBalanced,
    canOrder: isShiftOpen && hasItems && isHeadcountBalanced,
    canCheckout: isShiftOpen && hasItems && isHeadcountBalanced,
    blockReason: reasons.join(' / ')
  };
}
