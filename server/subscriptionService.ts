export type SubscriptionPlanCode = 'FREE' | 'PRO' | 'ANNUAL';

export type SubscriptionRecord = {
  id: string;
  plan_code: SubscriptionPlanCode;
  billing_cycle: 'monthly' | 'yearly';
  tax_addon_enabled: number;
  billing_source?: 'google_play' | 'card_gateway' | null;
  card_binding_ref?: string | null;
  trial_used?: number;
  trial_started_at?: number | null;
  trial_ends_at?: number | null;
  status: 'active' | 'inactive';
  started_at: number;
  updated_at: number;
};

export function ensureSubscriptionTables(db: any) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      plan_code TEXT NOT NULL,
      billing_cycle TEXT NOT NULL,
      tax_addon_enabled INTEGER NOT NULL DEFAULT 0,
      billing_source TEXT,
      card_binding_ref TEXT,
      trial_used INTEGER NOT NULL DEFAULT 0,
      trial_started_at INTEGER,
      trial_ends_at INTEGER,
      status TEXT NOT NULL DEFAULT 'active',
      started_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);

  const columns = db.prepare("PRAGMA table_info(subscriptions)").all() as any[];
  const names = new Set(columns.map((c: any) => c.name));
  if (!names.has('billing_source')) db.exec('ALTER TABLE subscriptions ADD COLUMN billing_source TEXT');
  if (!names.has('card_binding_ref')) db.exec('ALTER TABLE subscriptions ADD COLUMN card_binding_ref TEXT');
  if (!names.has('trial_used')) db.exec('ALTER TABLE subscriptions ADD COLUMN trial_used INTEGER NOT NULL DEFAULT 0');
  if (!names.has('trial_started_at')) db.exec('ALTER TABLE subscriptions ADD COLUMN trial_started_at INTEGER');
  if (!names.has('trial_ends_at')) db.exec('ALTER TABLE subscriptions ADD COLUMN trial_ends_at INTEGER');

  const row = db.prepare("SELECT id FROM subscriptions WHERE status = 'active' ORDER BY updated_at DESC LIMIT 1").get();
  if (!row) {
    saveSubscriptionPlan(db, {
      plan_code: 'FREE',
      billing_cycle: 'monthly',
      tax_addon_enabled: 0,
      trial_used: 0,
      status: 'active'
    });
  }
}

export function saveSubscriptionPlan(
  db: any,
  payload: {
    plan_code: SubscriptionPlanCode;
    billing_cycle: 'monthly' | 'yearly';
    tax_addon_enabled?: number;
    billing_source?: 'google_play' | 'card_gateway' | null;
    card_binding_ref?: string | null;
    trial_used?: number;
    trial_started_at?: number | null;
    trial_ends_at?: number | null;
    status?: 'active' | 'inactive'
  }
) {
  db.prepare("UPDATE subscriptions SET status = 'inactive' WHERE status = 'active'").run();
  const now = Date.now();
  const record: SubscriptionRecord = {
    id: `SUB-${now}-${Math.random().toString(16).slice(2)}`,
    plan_code: payload.plan_code,
    billing_cycle: payload.billing_cycle,
    tax_addon_enabled: Number(payload.tax_addon_enabled || 0),
    billing_source: payload.billing_source || null,
    card_binding_ref: payload.card_binding_ref || null,
    trial_used: Number(payload.trial_used || 0),
    trial_started_at: payload.trial_started_at ?? null,
    trial_ends_at: payload.trial_ends_at ?? null,
    status: payload.status || 'active',
    started_at: now,
    updated_at: now
  };
  db.prepare(
    `
    INSERT INTO subscriptions (id, plan_code, billing_cycle, tax_addon_enabled, billing_source, card_binding_ref, trial_used, trial_started_at, trial_ends_at, status, started_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `
  ).run(
    record.id,
    record.plan_code,
    record.billing_cycle,
    record.tax_addon_enabled,
    record.billing_source,
    record.card_binding_ref,
    record.trial_used,
    record.trial_started_at,
    record.trial_ends_at,
    record.status,
    record.started_at,
    record.updated_at
  );
  return record;
}

export function getActiveSubscription(db: any): SubscriptionRecord {
  const row = db.prepare("SELECT * FROM subscriptions WHERE status = 'active' ORDER BY updated_at DESC LIMIT 1").get() as SubscriptionRecord | undefined;
  if (row) return row;
  return saveSubscriptionPlan(db, { plan_code: 'FREE', billing_cycle: 'monthly', tax_addon_enabled: 0, status: 'active' });
}

export function startTrialSubscription(
  db: any,
  payload: { billing_source: 'google_play' | 'card_gateway'; card_binding_ref?: string | null; tax_addon_enabled?: number }
) {
  if (!payload.card_binding_ref) {
    throw new Error('Card binding required before starting trial');
  }

  const used = db.prepare('SELECT COUNT(1) AS c FROM subscriptions WHERE trial_used = 1').get() as any;
  if (Number(used?.c || 0) > 0) {
    throw new Error('Trial already used for this merchant');
  }

  const now = Date.now();
  const sevenDays = 7 * 24 * 60 * 60 * 1000;
  return saveSubscriptionPlan(db, {
    plan_code: 'PRO',
    billing_cycle: 'monthly',
    tax_addon_enabled: Number(payload.tax_addon_enabled || 0),
    billing_source: payload.billing_source,
    card_binding_ref: payload.card_binding_ref,
    trial_used: 1,
    trial_started_at: now,
    trial_ends_at: now + sevenDays,
    status: 'active'
  });
}

export function getSubscriptionPolicy(subscription: SubscriptionRecord, now = Date.now()) {
  const trialEnd = subscription.trial_ends_at ? Number(subscription.trial_ends_at) : null;
  const hasTrialWindow = Boolean(subscription.trial_started_at && trialEnd);
  const isTrial = Boolean(hasTrialWindow && trialEnd && trialEnd >= now);
  const isExpiredTrial = Boolean(hasTrialWindow && trialEnd && trialEnd < now);
  const isDirectPaidPlan = !hasTrialWindow && (subscription.plan_code === 'PRO' || subscription.plan_code === 'ANNUAL');
  const isPaid = isDirectPaidPlan || isTrial;
  return {
    isPaid,
    isTrial,
    isExpiredTrial,
    trialEndsAt: trialEnd,
    historyDays: isPaid ? null : 30,
    canExport: isPaid,
    canUseAdvancedSearch: isPaid,
    canUseTaxReports: isPaid && Boolean(subscription.tax_addon_enabled),
    maxAdminLogins: isPaid ? null : 1,
    canCreateStaffLogin: isPaid
  };
}
