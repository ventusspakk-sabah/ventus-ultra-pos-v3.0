import { PosOrder, PosVoucher } from '../types';

function buildDateStamp(now: string) {
  return now.split('T')[0].replace(/-/g, '');
}

function buildSequence(voucherCount: number) {
  return String(voucherCount + 1).padStart(3, '0');
}

export function buildReceiptVoucher(input: {
  finalizedOrder: PosOrder;
  currentUserName: string;
  voucherCount: number;
  now?: string;
}): PosVoucher {
  const now = input.now || new Date().toISOString();
  const dateStamp = buildDateStamp(now);
  const sequence = buildSequence(input.voucherCount);

  return {
    id: `VCH-REC-${Date.now()}`,
    number: `REC-${dateStamp}-${sequence}`,
    type: 'REC',
    amount: Number(input.finalizedOrder.grandTotal || 0),
    note: `Sale: ${input.finalizedOrder.customerName || 'Walk-in'}`,
    timestamp: now,
    operator: input.currentUserName
  };
}

export function buildShiftVoucher(input: {
  shiftId: string;
  operator: string;
  actualCash: number;
  voucherCount: number;
  remark?: string;
  now?: string;
}): PosVoucher {
  const now = input.now || new Date().toISOString();
  const dateStamp = buildDateStamp(now);
  const sequence = buildSequence(input.voucherCount);

  return {
    id: `VOU-SHF-${Date.now()}`,
    number: `SHF-${dateStamp}-${sequence}`,
    type: 'SHF',
    amount: Number(input.actualCash || 0),
    note: `Shift Closed: ${input.operator}${input.remark ? ` | Reason: ${input.remark}` : ''}`,
    timestamp: now,
    operator: input.operator
  };
}
