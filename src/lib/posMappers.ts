export function normalizeCustomerRow(row: any) {
  return {
    ...row,
    type: row.is_agent ? 'Agent' : 'Regular',
    balance: Number(row.wallet_balance || 0),
    points: Number(row.points_balance || 0),
    pending_commission: Number(row.pending_commission || 0),
    debts: row.debts || []
  };
}

export function normalizeWithdrawalVoucher(row: any) {
  return {
    id: row.id,
    type: 'WTH' as const,
    recipientType: row.user_type === 'staff' ? 'therapist' : 'agent',
    recipientId: row.user_id,
    amount: Number(row.amount || 0),
    status: String(row.status || '').toUpperCase(),
    createdAt: row.request_time ? new Date(Number(row.request_time)).toISOString() : new Date().toISOString()
  };
}

export function mergeCommissionSummary(staff: any[], customers: any[], summary: any[]) {
  const staffWithBalance = staff.map((s) => {
    const row = summary.find((x) => x.user_id === s.id && x.user_type === 'staff');
    return { ...s, balance: Number(row?.balance || 0) };
  });

  const customersWithCommission = customers.map((c) => {
    const row = summary.find((x) => x.user_id === c.id && x.user_type === 'agent');
    return { ...c, pending_commission: Number(row?.balance || 0) };
  });

  return {
    staff: staffWithBalance,
    customers: customersWithCommission
  };
}

export function normalizeShiftRow(row: any) {
  return {
    ...row,
    startTime: row.opening_time ? new Date(Number(row.opening_time)).toISOString() : row.startTime,
    endTime: row.closing_time ? new Date(Number(row.closing_time)).toISOString() : row.endTime,
    initialCash: Number(row.opened_cash ?? row.initialCash ?? 0),
    expectedCash: Number(row.expectedCash ?? row.expected_cash ?? 0),
    actualCash: row.actual_cash !== undefined ? Number(row.actual_cash) : row.actualCash,
    status: String(row.status || '').toUpperCase()
  };
}
