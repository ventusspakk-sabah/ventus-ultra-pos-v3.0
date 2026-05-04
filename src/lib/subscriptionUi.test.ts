import { describe, expect, it } from 'vitest';
import { getSubscriptionBadge, getSubscriptionLimitsCopy } from './subscriptionUi';

describe('subscriptionUi', () => {
  it('FREE 應顯示 30 天限制與不可導出', () => {
    const badge = getSubscriptionBadge({ plan_code: 'FREE', tax_addon_enabled: 0 });
    const copy = getSubscriptionLimitsCopy({
      historyDays: 30,
      canExport: false,
      canUseTaxReports: false,
      maxAdminLogins: 1,
      canCreateStaffLogin: false
    });
    expect(badge.label).toBe('免費版');
    expect(copy.join(' | ')).toContain('最近 30 天');
    expect(copy.join(' | ')).toContain('不可導出');
    expect(copy.join(' | ')).toContain('1 個 Admin');
    expect(copy.join(' | ')).toContain('員工登入需升級');
  });

  it('PRO + 稅務加購應顯示完整歷史與 Tax Add-on', () => {
    const badge = getSubscriptionBadge({ plan_code: 'PRO', tax_addon_enabled: 1 });
    const copy = getSubscriptionLimitsCopy({
      historyDays: null,
      canExport: true,
      canUseTaxReports: true,
      maxAdminLogins: null,
      canCreateStaffLogin: true
    });
    expect(badge.label).toContain('專業版');
    expect(badge.label).toContain('Tax');
    expect(copy.join(' | ')).toContain('完整歷史');
    expect(copy.join(' | ')).toContain('稅務報表已開通');
    expect(copy.join(' | ')).toContain('可建立員工登入');
  });

  it('Trial 應顯示試用中與到期提示', () => {
    const badge = getSubscriptionBadge({ plan_code: 'PRO', tax_addon_enabled: 0, trial_ends_at: Date.now() + 3600_000 });
    const copy = getSubscriptionLimitsCopy({
      historyDays: null,
      canExport: true,
      canUseTaxReports: false,
      maxAdminLogins: null,
      canCreateStaffLogin: true,
      isTrial: true,
      trialEndsAt: Date.now() + 3600_000
    });
    expect(badge.label).toContain('試用中');
    expect(copy.join(' | ')).toContain('7 天試用');
  });

  it('Expired trial 應提示已回到免費版限制', () => {
    const copy = getSubscriptionLimitsCopy({
      historyDays: 30,
      canExport: false,
      canUseTaxReports: false,
      maxAdminLogins: 1,
      canCreateStaffLogin: false,
      isExpiredTrial: true
    });
    expect(copy.join(' | ')).toContain('試用已到期');
    expect(copy.join(' | ')).toContain('免費版限制');
  });

  it('Expired trial badge 不應繼續顯示為專業版', () => {
    const badge = getSubscriptionBadge({ plan_code: 'PRO', trial_ends_at: Date.now() - 1000 });
    expect(badge.label).toContain('試用已到期');
    expect(badge.label).toContain('免費版');
  });
});
