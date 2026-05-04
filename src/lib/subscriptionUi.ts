export function getSubscriptionBadge(subscription: { plan_code?: string; tax_addon_enabled?: number; trial_ends_at?: number | null }) {
  const plan = String(subscription?.plan_code || 'FREE').toUpperCase();
  const tax = Boolean(subscription?.tax_addon_enabled);
  const isTrial = Boolean(subscription?.trial_ends_at && Number(subscription.trial_ends_at) >= Date.now());
  const isExpiredTrial = Boolean(subscription?.trial_ends_at && Number(subscription.trial_ends_at) < Date.now());
  const baseLabel =
    plan === 'ANNUAL' ? '年費版' :
    plan === 'PRO' ? '專業版' :
    '免費版';

  return {
    label: isExpiredTrial
      ? '試用已到期 · 免費版'
      : `${isTrial ? '試用中 · ' : ''}${tax ? `${baseLabel} · Tax Add-on` : baseLabel}`,
    tone:
      plan === 'FREE' ? 'slate' :
      plan === 'ANNUAL' ? 'emerald' :
      'violet'
  };
}

export function getSubscriptionLimitsCopy(policy: {
  historyDays: number | null;
  canExport: boolean;
  canUseTaxReports: boolean;
  maxAdminLogins?: number | null;
  canCreateStaffLogin?: boolean;
  isTrial?: boolean;
  isExpiredTrial?: boolean;
  trialEndsAt?: number | null;
}) {
  const lines: string[] = [];
  if (policy.isTrial) {
    lines.push(`7 天試用進行中${policy.trialEndsAt ? `，到期：${new Date(policy.trialEndsAt).toLocaleString()}` : ''}`);
  } else if (policy.isExpiredTrial) {
    lines.push('7 天試用已到期，系統已回到免費版限制');
  }
  lines.push(policy.historyDays === null ? '可查看完整歷史資料' : `僅可查看最近 ${policy.historyDays} 天資料`);
  lines.push(policy.canExport ? '可導出報表' : '不可導出報表');
  lines.push(policy.canUseTaxReports ? '稅務報表已開通' : '稅務 / E-Invoice 未開通');
  lines.push(policy.maxAdminLogins === null || policy.maxAdminLogins === undefined ? '可建立多個 Admin / 員工登入' : `僅限 ${policy.maxAdminLogins} 個 Admin 登入`);
  lines.push(policy.canCreateStaffLogin ? '可建立員工登入與 PIN' : '員工登入需升級訂閱');
  return lines;
}
