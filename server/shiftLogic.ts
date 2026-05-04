/**
 * 計算尚未完成（pending_room / in_progress）且未作廢/未掛單的訂單數
 */
export function countOpenOrdersByStatus(db: any): number {
  const row = (db as any)
    .prepare(
      `
      SELECT COUNT(1) AS c
      FROM orders
      WHERE is_void = 0 AND is_hold = 0 AND status IN ('pending_room', 'in_progress')
    `
    )
    .get() as any;
  return Number(row?.c || 0);
}

export function getShiftCloseGuards(input: {
  openOrders: number;
  pendingRefunds: number;
  expectedCash: number;
  actualCash: number;
}) {
  const reasons: string[] = [];
  if (Number(input.openOrders || 0) > 0) reasons.push('open orders still exist');
  if (Number(input.pendingRefunds || 0) > 0) reasons.push('pending refunds still exist');
  const cashDiff = Number(input.actualCash || 0) - Number(input.expectedCash || 0);
  if (cashDiff !== 0) reasons.push(`cash difference detected: ${cashDiff}`);
  return {
    canClose: reasons.length === 0,
    reasons,
    cashDiff
  };
}
