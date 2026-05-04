const UNPAID_RECEIPT_STATUSES = new Set(['pending_room', 'in_progress', 'completed']);

export function buildReceiptSummary(history: Array<{ status?: string; grandTotal?: number }> = []) {
  const total = history.length;
  const paid = history.filter((row) => row.status === 'paid').length;
  const unpaid = history.filter((row) => UNPAID_RECEIPT_STATUSES.has(String(row.status || ''))).length;
  const voided = history.filter((row) => row.status === 'voided').length;
  const revenue = history
    .filter((row) => row.status === 'paid')
    .reduce((sum, row) => sum + Number(row.grandTotal || 0), 0);

  return {
    total,
    paid,
    unpaid,
    voided,
    revenue
  };
}

export function getReceiptStatusMeta(status: string | undefined) {
  if (status === 'pending_room') {
    return { label: '待派房', className: 'bg-amber-50 text-amber-600 border border-amber-100' };
  }
  if (status === 'in_progress') {
    return { label: '服務中', className: 'bg-blue-50 text-blue-600 border border-blue-100' };
  }
  if (status === 'completed') {
    return { label: '待收款', className: 'bg-violet-50 text-violet-600 border border-violet-100' };
  }
  if (status === 'voided') {
    return { label: '已退款', className: 'bg-rose-50 text-rose-500 border border-rose-100' };
  }

  return { label: '已收款', className: 'bg-emerald-50 text-emerald-500 border border-emerald-100' };
}
