export type CommissionEngineResult = {
  staffCommissions: Record<string, number>;
  agentCommission: number;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

function getItemBaseCommission(item: any): number {
  const type = String(item?.commissionType || item?.commission_rule_type || 'PERCENT').toUpperCase();
  const value = Number(item?.commissionValue ?? item?.commission_value ?? 0);

  if (type === 'FIXED') return value;
  // Default PERCENT
  return (Number(item?.price) || 0) * (value / 100);
}

/**
 * 佣金引擎（純計算，不寫 DB）：
 * - 技師：按「項目」計算，且把 qty 納入總佣金，再依 split 分配
 * - 代理：按「整單」subtotal * agentCommissionRate
 */
export function calculateCommissionsFromOrder(order: any): CommissionEngineResult {
  const staffCommissions: Record<string, number> = {};

  const items: any[] = Array.isArray(order?.items) ? order.items : [];
  for (const item of items) {
    const qty = Number(item?.qty ?? item?.quantity ?? 0) || 0;
    if (qty <= 0) continue;

    const totalItemComm = getItemBaseCommission(item) * qty;
    if (totalItemComm <= 0) continue;

    const assignedStaff: any[] = Array.isArray(item?.assignedStaff) ? item.assignedStaff : [];
    const cleaned = assignedStaff.filter((s) => s?.staffId);
    if (cleaned.length === 0) continue;

    const hasSplit = cleaned.some((s) => s?.split !== undefined && s?.split !== null);
    const shares = cleaned.map((s) => {
      if (hasSplit) return Number(s.split) || 0;
      return 100 / cleaned.length;
    });

    const totalShare = shares.reduce((a, b) => a + b, 0) || 1;

    cleaned.forEach((s, idx) => {
      const staffId = String(s.staffId);
      const ratio = shares[idx] / totalShare;
      staffCommissions[staffId] = (staffCommissions[staffId] || 0) + totalItemComm * ratio;
    });
  }

  // Agent commission: subtotal * rate (fallback: agentCommission if provided)
  const agentId = order?.agentId;
  const rate = Number(order?.agentCommissionRate ?? order?.agent_commission_rate ?? 0);
  const subtotal = Number(order?.subtotal ?? order?.totalPrice ?? order?.total_price ?? 0);
  const agentCommission =
    agentId && rate > 0 ? subtotal * rate : Number(order?.agentCommission ?? order?.agent_commission ?? 0);

  // Round for storage/printing
  for (const k of Object.keys(staffCommissions)) staffCommissions[k] = round2(staffCommissions[k]);

  return { staffCommissions, agentCommission: round2(agentCommission || 0) };
}

