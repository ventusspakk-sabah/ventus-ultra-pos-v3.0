import { PosOrder, PosShift } from '../types';

const BLOCKING_ORDER_STATUSES = new Set(['pending_room', 'in_progress', 'completed']);

export interface ShiftClosePrecheckResult {
  canClose: boolean;
  expectedCash: number;
  cashDiff: number;
  openOrders: PosOrder[];
  reasons: string[];
}

export function getShiftClosePrecheck(input: {
  currentShift: PosShift | null;
  orderHistory: PosOrder[];
  actualCash: number;
}): ShiftClosePrecheckResult {
  const expectedCash = Number(input.currentShift?.initialCash || 0) + Number(input.currentShift?.cashSales || 0);
  const openOrders = (input.orderHistory || []).filter((order) =>
    BLOCKING_ORDER_STATUSES.has(order.status)
  );
  const cashDiff = Number(input.actualCash || 0) - expectedCash;
  const reasons: string[] = [];

  if (openOrders.length > 0) {
    reasons.push(`仍有 ${openOrders.length} 張未完成訂單`);
  }

  if (cashDiff !== 0) {
    reasons.push(`現金差異 ${cashDiff > 0 ? '+' : ''}${cashDiff.toFixed(2)}`);
  }

  return {
    canClose: reasons.length === 0,
    expectedCash,
    cashDiff,
    openOrders,
    reasons
  };
}
