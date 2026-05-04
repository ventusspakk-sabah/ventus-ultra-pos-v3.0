import { describe, expect, it } from 'vitest';
import Database from 'better-sqlite3';
import { ensureSubscriptionTables, getActiveSubscription, getSubscriptionPolicy, saveSubscriptionPlan, startTrialSubscription } from './subscriptionService';

describe('subscriptionService', () => {
  it('FREE 應限制 30 天且不可導出', () => {
    const db = new Database(':memory:');
    ensureSubscriptionTables(db as any);
    const current = getActiveSubscription(db as any);
    const policy = getSubscriptionPolicy(current);
    expect(policy.historyDays).toBe(30);
    expect(policy.canExport).toBe(false);
    expect(policy.canUseTaxReports).toBe(false);
    expect(policy.maxAdminLogins).toBe(1);
    expect(policy.canCreateStaffLogin).toBe(false);
  });

  it('PRO + TAX_ADDON 應可全歷史、可導出、可用稅務報表', () => {
    const db = new Database(':memory:');
    ensureSubscriptionTables(db as any);
    saveSubscriptionPlan(db as any, { plan_code: 'PRO', billing_cycle: 'monthly', tax_addon_enabled: 1, status: 'active' });
    const current = getActiveSubscription(db as any);
    const policy = getSubscriptionPolicy(current);
    expect(policy.historyDays).toBe(null);
    expect(policy.canExport).toBe(true);
    expect(policy.canUseTaxReports).toBe(true);
    expect(policy.maxAdminLogins).toBe(null);
    expect(policy.canCreateStaffLogin).toBe(true);
  });

  it('TRIAL 7 天在有效期內應開啟付費能力，但標記為試用中', () => {
    const db = new Database(':memory:');
    ensureSubscriptionTables(db as any);
    startTrialSubscription(db as any, { billing_source: 'card_gateway', card_binding_ref: 'pm_123' });
    const current = getActiveSubscription(db as any);
    const policy = getSubscriptionPolicy(current, Date.now());
    expect(policy.isTrial).toBe(true);
    expect(policy.isPaid).toBe(true);
    expect(policy.historyDays).toBe(null);
    expect(policy.canCreateStaffLogin).toBe(true);
  });

  it('未綁卡不能開 Trial，且每商戶只能使用一次', () => {
    const db = new Database(':memory:');
    ensureSubscriptionTables(db as any);
    expect(() => startTrialSubscription(db as any, { billing_source: 'card_gateway' as any })).toThrow(/card/i);
    startTrialSubscription(db as any, { billing_source: 'google_play', card_binding_ref: 'gp_123' });
    expect(() => startTrialSubscription(db as any, { billing_source: 'google_play', card_binding_ref: 'gp_456' })).toThrow(/already used/i);
  });

  it('Trial 到期後應自動回到 Free 限制，但保留已試用紀錄', () => {
    const db = new Database(':memory:');
    ensureSubscriptionTables(db as any);
    const trial = startTrialSubscription(db as any, { billing_source: 'card_gateway', card_binding_ref: 'pm_123' });
    const policy = getSubscriptionPolicy(trial, Number(trial.trial_ends_at) + 1);
    expect(policy.isTrial).toBe(false);
    expect(policy.isExpiredTrial).toBe(true);
    expect(policy.isPaid).toBe(false);
    expect(policy.historyDays).toBe(30);
    expect(policy.canCreateStaffLogin).toBe(false);
  });
});
