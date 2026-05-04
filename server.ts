import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';
import { calculateCommissionsFromOrder } from './server/commissionEngine';
import { isAdminPin } from './server/security';
import { isOverdraw } from './server/withdrawalLogic';
import { countOpenOrdersByStatus } from './server/shiftLogic';
import { ensureReceiptTables, createReceipt, listReceipts, getReceiptById } from './server/receiptService';
import { getUserFromPin, hasPermission, type PermissionKey } from './server/rbac';
import { ensureRefundTables, createFullRefund } from './server/refundService';
import { ensureStockTables, listInventoryItems, listStockMovements, upsertInventoryItem, adjustStock } from './server/stockService';
import { buildSalesSummary, exportReceiptsCsv, exportSalesSummaryPdf } from './server/reportService';
import { createPaymentProvider } from './server/payments/providerFactory';
import { createPrintProvider } from './server/hardware/providerFactory';
import { ensureCustomerTables, upsertCustomer, listCustomers, getCustomerById, adjustCustomerWallet, listCustomerWalletLedger } from './server/customerService';
import { createWithdrawalRequest, processWithdrawalRequest } from './server/commissionLedger';
import { getShiftCloseGuards } from './server/shiftLogic';
import { ensureSubscriptionTables, getActiveSubscription, getSubscriptionPolicy, saveSubscriptionPlan, startTrialSubscription } from './server/subscriptionService';
import { buildTaxSummary, buildEinvoicePreview } from './server/taxService';
import { bootstrapMerchant, createStore, ensureIdentityTables, getMerchantProfile, listEmployeeAccounts, upsertEmployeeAccount } from './server/identityService';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Database (resolve relative to project root)
const db = new Database(path.resolve(process.cwd(), 'ventus.db'));
db.pragma('journal_mode = WAL');

// Create Tables
db.exec(`
  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    total_price REAL NOT NULL,
    pax_m INTEGER DEFAULT 0,
    pax_f INTEGER DEFAULT 0,
    room_id TEXT,
    items JSON NOT NULL,
    status TEXT,
    timestamp INTEGER NOT NULL,
    is_void INTEGER DEFAULT 0,
    is_hold INTEGER DEFAULT 0,
    staff_commissions JSON,
    agent_id TEXT,
    agent_commission REAL,
    agent_commission_rate REAL,
    customer_id TEXT,
    wallet_payment REAL,
    operator_name TEXT,
    completed_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS commission_transactions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    user_type TEXT NOT NULL, -- 'staff' | 'agent'
    type TEXT NOT NULL,      -- 'earn' | 'pay' | 'withdraw_apply' | 'withdraw_approve' | 'withdraw_reject' | 'adjust'
    amount REAL NOT NULL,
    balance REAL NOT NULL,
    related_id TEXT,
    description TEXT,
    operator_id TEXT,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS withdrawal_requests (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    user_type TEXT NOT NULL,
    amount REAL NOT NULL,
    status TEXT NOT NULL, -- 'pending' | 'approved' | 'rejected' | 'cancelled'
    request_time INTEGER NOT NULL,
    approved_time INTEGER,
    reject_reason TEXT,
    payment_method TEXT,
    account_info TEXT,
    processed_by TEXT,
    remarks TEXT
  );

  CREATE TABLE IF NOT EXISTS shifts (
    id TEXT PRIMARY KEY,
    opened_by TEXT NOT NULL,
    opening_time INTEGER NOT NULL,
    closing_time INTEGER,
    opened_cash REAL NOT NULL,
    expected_cash REAL,
    actual_cash REAL,
    status TEXT NOT NULL -- 'open' | 'closed'
  );

  CREATE TABLE IF NOT EXISTS cash_log (
    id TEXT PRIMARY KEY,
    shift_id TEXT NOT NULL,
    type TEXT NOT NULL, -- 'pay_in' | 'pay_out'
    amount REAL NOT NULL,
    description TEXT,
    timestamp INTEGER NOT NULL,
    operator_id TEXT
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    details TEXT,
    operator_id TEXT,
    created_at INTEGER NOT NULL
  );
`);

// Additional "tool-grade" tables (Loyverse-style receipts)
ensureReceiptTables(db as any);
ensureRefundTables(db as any);
ensureStockTables(db as any);
ensureCustomerTables(db as any);
ensureSubscriptionTables(db as any);
ensureIdentityTables(db as any);
if (!getMerchantProfile(db as any)?.merchant) {
  bootstrapMerchant(db as any, {
    businessName: 'Ventus Spa & Wellness',
    adminName: 'Main Admin',
    adminPin: '2222'
  });
}

function ensureColumn(table: string, col: string, type: string) {
  const info = db.prepare(`PRAGMA table_info(${table})`).all() as any[];
  const exists = info.some((r) => r.name === col);
  if (!exists) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${type}`);
  }
}

// Backwards-compatible migrations for existing ventus.db
ensureColumn('orders', 'status', 'TEXT');
ensureColumn('orders', 'staff_commissions', 'JSON');
ensureColumn('orders', 'agent_id', 'TEXT');
ensureColumn('orders', 'agent_commission', 'REAL');
ensureColumn('orders', 'agent_commission_rate', 'REAL');
ensureColumn('orders', 'customer_id', 'TEXT');
ensureColumn('orders', 'wallet_payment', 'REAL');
ensureColumn('orders', 'operator_name', 'TEXT');
ensureColumn('orders', 'completed_at', 'INTEGER');

function insertAuditLog(action: string, entityType: string, entityId: string, details?: any, operatorId?: string) {
  try {
    db.prepare(
      `
      INSERT INTO audit_logs (id, action, entity_type, entity_id, details, operator_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `
    ).run(
      `AUD-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      action,
      entityType,
      entityId,
      details ? JSON.stringify(details) : null,
      operatorId || null,
      Date.now()
    );
  } catch (e) {
    // Audit logging should never break core POS flows
    console.warn('Audit log insert failed:', e);
  }
}

function requirePerm(perm: PermissionKey) {
  return (req: any, res: any, next: any) => {
    const pin = req.headers['x-user-pin'] as string | undefined;
    const user = getUserFromPin(pin || null, db as any);
    if (!hasPermission(user, perm)) {
      return res.status(403).json({ success: false, message: `Missing permission: ${perm}` });
    }
    (req as any).rbacUser = user;
    next();
  };
}

function resolveWindowByPlan(db: any, from?: number, to?: number) {
  const subscription = getActiveSubscription(db as any);
  const policy = getSubscriptionPolicy(subscription);
  let nextFrom = from;
  const nextTo = to;
  let truncatedByPlan = false;

  if (policy.historyDays !== null) {
    const cutoff = Date.now() - policy.historyDays * 24 * 60 * 60 * 1000;
    if (!nextFrom || nextFrom < cutoff) {
      nextFrom = cutoff;
      truncatedByPlan = true;
    }
  }

  return { subscription, policy, from: nextFrom, to: nextTo, truncatedByPlan };
}


async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware
  app.use(cors());
  app.use(bodyParser.json());

  // API Routes
  const router = express.Router();

  // Health check
  router.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  router.post('/auth/pin-login', (req, res) => {
    const pin = String(req.body?.pin || '');
    const user = getUserFromPin(pin || null, db as any);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid PIN' });
    }
    res.json({ success: true, data: user });
  });

  // Subscription / SaaS plan
  router.get('/subscription/current', requirePerm('sales.checkout'), (req, res) => {
    const subscription = getActiveSubscription(db as any);
    const policy = getSubscriptionPolicy(subscription);
    res.json({ success: true, data: { subscription, policy } });
  });

  // Merchant / stores / employees
  router.get('/merchant/profile', requirePerm('sales.checkout'), (req, res) => {
    res.json({ success: true, data: getMerchantProfile(db as any) });
  });

  router.get('/merchant/employees', requirePerm('sales.checkout'), (req, res) => {
    const profile = getMerchantProfile(db as any);
    if (!profile?.merchant?.id) return res.status(404).json({ success: false, message: 'Merchant not found' });
    const data = listEmployeeAccounts(db as any, profile.merchant.id);
    res.json({ success: true, data });
  });

  router.post('/merchant/stores', requirePerm('audit.view'), (req, res) => {
    try {
      const profile = getMerchantProfile(db as any);
      if (!profile?.merchant?.id) return res.status(404).json({ success: false, message: 'Merchant not found' });
      const payload = req.body || {};
      const row = createStore(db as any, {
        merchantId: profile.merchant.id,
        name: payload.name,
        code: payload.code || null,
        isMain: Boolean(payload.isMain)
      });
      insertAuditLog('STORE_CREATE', 'store', row.id, { name: row.name, code: row.code }, (req as any).rbacUser?.id);
      res.status(201).json({ success: true, data: row });
    } catch (e: any) {
      res.status(400).json({ success: false, message: e.message || 'Store create failed' });
    }
  });

  router.post('/merchant/employees', requirePerm('audit.view'), (req, res) => {
    try {
      const profile = getMerchantProfile(db as any);
      if (!profile?.merchant?.id) return res.status(404).json({ success: false, message: 'Merchant not found' });
      const subscription = getActiveSubscription(db as any);
      const policy = getSubscriptionPolicy(subscription);
      const payload = req.body || {};
      const row = upsertEmployeeAccount(
        db as any,
        {
          merchantId: profile.merchant.id,
          storeId: payload.storeId || profile.store?.id || null,
          name: payload.name,
          role: payload.role || 'Therapist',
          pin: payload.pin || null,
          canLogin: Boolean(payload.canLogin),
          employeeId: payload.id || undefined
        },
        { canCreateStaffLogin: policy.canCreateStaffLogin }
      );
      insertAuditLog(payload.id ? 'EMPLOYEE_UPDATE' : 'EMPLOYEE_CREATE', 'employee', row.id, { role: row.role, can_login: row.can_login }, (req as any).rbacUser?.id);
      res.status(payload.id ? 200 : 201).json({ success: true, data: row, meta: { canCreateStaffLogin: policy.canCreateStaffLogin } });
    } catch (e: any) {
      res.status(400).json({ success: false, message: e.message || 'Employee save failed' });
    }
  });

  router.post('/subscription/activate', requirePerm('audit.view'), (req, res) => {
    try {
      const payload = req.body || {};
      const record = saveSubscriptionPlan(db as any, {
        plan_code: payload.plan_code,
        billing_cycle: payload.billing_cycle || 'monthly',
        tax_addon_enabled: Number(payload.tax_addon_enabled || 0),
        billing_source: payload.billing_source || null,
        card_binding_ref: payload.card_binding_ref || null,
        trial_used: Number(payload.trial_used || 0),
        trial_started_at: payload.trial_started_at ?? null,
        trial_ends_at: payload.trial_ends_at ?? null,
        status: 'active'
      });
      insertAuditLog('SUBSCRIPTION_ACTIVATE', 'subscription', record.id, payload, (req as any).rbacUser?.id);
      res.status(201).json({ success: true, data: record });
    } catch (e: any) {
      res.status(400).json({ success: false, message: e.message || 'Subscription activate failed' });
    }
  });

  router.post('/subscription/start-trial', requirePerm('audit.view'), (req, res) => {
    try {
      const payload = req.body || {};
      const record = startTrialSubscription(db as any, {
        billing_source: payload.billing_source,
        card_binding_ref: payload.card_binding_ref,
        tax_addon_enabled: Number(payload.tax_addon_enabled || 0)
      });
      insertAuditLog('SUBSCRIPTION_TRIAL_START', 'subscription', record.id, payload, (req as any).rbacUser?.id);
      res.status(201).json({ success: true, data: record });
    } catch (e: any) {
      res.status(400).json({ success: false, message: e.message || 'Trial start failed' });
    }
  });

  // Orders API
  router.get('/orders', (req, res) => {
    const orders = db.prepare('SELECT * FROM orders ORDER BY timestamp DESC').all();
    res.json({
      success: true,
      data: orders.map((o: any) => ({
        ...o,
        items: JSON.parse(o.items),
        staff_commissions: o.staff_commissions ? JSON.parse(o.staff_commissions) : null
      }))
    });
  });

  router.post('/orders', (req, res) => {
    const order = req.body || {};

    const orderId = order.id || `API-INV-${Math.round(Date.now() / 1000)}`;
    const timestamp = order.timestamp
      ? (typeof order.timestamp === 'string' ? Date.parse(order.timestamp) : order.timestamp)
      : Date.now();

    const paxM =
      order.paxM ??
      order.pax_m ??
      order.pax?.m ??
      order.pax?.male ??
      0;
    const paxF =
      order.paxF ??
      order.pax_f ??
      order.pax?.f ??
      order.pax?.female ??
      0;

    const roomId = order.roomId ?? order.room_id ?? null;

    const totalPrice =
      order.totalPrice ??
      order.total_price ??
      order.grandTotal ??
      order.final_amount ??
      0;

    const status = order.status ?? null;
    const isVoid = Boolean(order.isVoid ?? order.is_void ?? (status === 'voided'));
    const isHold = Boolean(order.isHold ?? order.is_hold ?? (status === 'tab'));

    const items = Array.isArray(order.items) ? order.items : [];
    const staffCommissions =
      order.staffCommissions && typeof order.staffCommissions === 'object' ? order.staffCommissions : null;
    const agentId = order.agentId ?? order.agent_id ?? null;
    const agentCommission = Number(order.agentCommission ?? order.agent_commission ?? 0) || 0;
    const agentCommissionRate = Number(order.agentCommissionRate ?? order.agent_commission_rate ?? 0) || 0;
    const customerId = order.customerId ?? order.customer_id ?? null;
    const walletPayment = Number(order.walletPayment ?? order.wallet_payment ?? 0) || 0;
    const operatorName = order.staff ?? order.operator_name ?? order.operator ?? null;
    const completedAt = order.completedAt
      ? (typeof order.completedAt === 'string' ? Date.parse(order.completedAt) : Number(order.completedAt))
      : null;

    // Use INSERT OR REPLACE to support updating status (e.g. voiding)
    const insertOrder = db.prepare(`
      INSERT OR REPLACE INTO orders (
        id, total_price, pax_m, pax_f, room_id, items, status,
        timestamp, is_void, is_hold,
        staff_commissions, agent_id, agent_commission, agent_commission_rate,
        customer_id, wallet_payment, operator_name, completed_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertOrder.run(
      orderId,
      totalPrice,
      paxM || 0,
      paxF || 0,
      roomId,
      JSON.stringify(items),
      status,
      timestamp,
      isVoid ? 1 : 0,
      isHold ? 1 : 0,
      staffCommissions ? JSON.stringify(staffCommissions) : null,
      agentId,
      agentCommission,
      agentCommissionRate,
      customerId,
      walletPayment,
      operatorName,
      completedAt
    );

    insertAuditLog('ORDER_UPSERT', 'order', orderId, { status, totalPrice, isVoid, isHold }, operatorName || undefined);

    // If order is completed (not hold, not void), process commissions.
    // Frontend may send staffCommissions mapping or item-level assignments; we support both.
    if (!isHold && !isVoid) {
      // 1) Staff commissions
      if (staffCommissions) {
        for (const [staffId, commissionAmount] of Object.entries(staffCommissions)) {
          const existingTx = db
            .prepare(
              'SELECT id FROM commission_transactions WHERE user_id = ? AND related_id = ? AND type = ?'
            )
            .get(staffId, orderId, 'earn');
          if (existingTx) continue;

          const lastTx = db
            .prepare(
              'SELECT balance FROM commission_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1'
            )
            .get(staffId) as any;
          const currentBalance = lastTx ? lastTx.balance : 0;
          const newBalance = currentBalance + (Number(commissionAmount) || 0);

          db.prepare(
            `
            INSERT INTO commission_transactions (id, user_id, user_type, type, amount, balance, related_id, description, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          `
          ).run(
            `tx-${Date.now()}-${staffId}`,
            staffId,
            'staff',
            'earn',
            Number(commissionAmount) || 0,
            newBalance,
            orderId,
            `Staff Commission for Order ${orderId}`,
            Date.now()
          );
        }
      }

      // 2) Agent commissions (if provided by frontend)
      if (agentId && Number(agentCommission) > 0) {
        const existingAgentTx = db
          .prepare(
            'SELECT id FROM commission_transactions WHERE user_id = ? AND related_id = ? AND type = ?'
          )
          .get(agentId, orderId, 'earn');
        if (!existingAgentTx) {
          const lastAgentTx = db
            .prepare(
              'SELECT balance FROM commission_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1'
            )
            .get(agentId) as any;
          const currentAgentBalance = lastAgentTx ? lastAgentTx.balance : 0;
          const newAgentBalance = currentAgentBalance + Number(agentCommission);

          db.prepare(
            `
            INSERT INTO commission_transactions (id, user_id, user_type, type, amount, balance, related_id, description, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          `
          ).run(
            `tx-agent-${Date.now()}-${agentId}`,
            agentId,
            'agent',
            'earn',
            Number(agentCommission),
            newAgentBalance,
            orderId,
            `Agent Commission for Order ${orderId}`,
            Date.now()
          );
        }
      }
    }

    // If order was voided, reverse any commissions
    if (isVoid) {
      // Reverse staff commissions
      const staffIds = db
        .prepare('SELECT DISTINCT user_id FROM commission_transactions WHERE related_id = ? AND user_type = ?')
        .all(orderId, 'staff') as any[];

      staffIds.forEach((row: any) => {
        const staffId = row.user_id;
        const reversed = db
          .prepare(
            'SELECT id FROM commission_transactions WHERE user_id = ? AND related_id = ? AND type = ?'
          )
          .get(staffId, orderId, 'void_reverse');
        if (reversed) return;

        const earnTx = db
          .prepare(
            'SELECT amount FROM commission_transactions WHERE user_id = ? AND related_id = ? AND type = ?'
          )
          .get(staffId, orderId, 'earn') as any;
        if (!earnTx) return;

        const lastTx = db
          .prepare(
            'SELECT balance FROM commission_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1'
          )
          .get(staffId) as any;
        const currentBalance = lastTx ? lastTx.balance : 0;
        const newBalance = currentBalance - earnTx.amount;

        db.prepare(
          `
          INSERT INTO commission_transactions (id, user_id, user_type, type, amount, balance, related_id, description, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
        ).run(
          `rev-${Date.now()}-${staffId}`,
          staffId,
          'staff',
          'void_reverse',
          -earnTx.amount,
          newBalance,
          orderId,
          `Commission Reversal for Voided Order ${orderId}`,
          Date.now()
        );
      });

      // Reverse agent commissions
      if (order.agentId) {
        const reversed = db
          .prepare(
            'SELECT id FROM commission_transactions WHERE user_id = ? AND related_id = ? AND type = ?'
          )
          .get(order.agentId, orderId, 'void_reverse');
        if (!reversed) {
          const earnTx = db
            .prepare(
              'SELECT amount FROM commission_transactions WHERE user_id = ? AND related_id = ? AND type = ?'
            )
            .get(order.agentId, orderId, 'earn') as any;
          if (earnTx) {
            const lastTx = db
              .prepare(
                'SELECT balance FROM commission_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1'
              )
              .get(order.agentId) as any;
            const currentBalance = lastTx ? lastTx.balance : 0;
            const newBalance = currentBalance - earnTx.amount;

            db.prepare(
              `
              INSERT INTO commission_transactions (id, user_id, user_type, type, amount, balance, related_id, description, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `
            ).run(
              `rev-agent-${Date.now()}-${order.agentId}`,
              order.agentId,
              'agent',
              'void_reverse',
              -earnTx.amount,
              newBalance,
              orderId,
              `Agent Reversal ${orderId}`,
              Date.now()
            );
          }
        }
      }
    }

    res.status(201).json({ success: true, data: { ...order, id: orderId, timestamp } });
  });

  // Receipts (Loyverse-style "final financial voucher")
  router.post('/receipts', requirePerm('sales.checkout'), (req, res) => {
    try {
      const pin = req.headers['x-user-pin'] as string | undefined;
      const user = getUserFromPin(pin || null, db as any);
      const { idempotencyKey, orderId, payments, storeId } = req.body || {};
      const receipt = createReceipt(db as any, {
        idempotencyKey,
        orderId,
        payments: payments || [],
        storeId: storeId || null,
        operatorName: user?.name || null
      });
      insertAuditLog('RECEIPT_CREATE', 'receipt', receipt.id, { orderId, total: receipt.total }, user?.id);
      res.status(201).json({ success: true, data: receipt });
    } catch (e: any) {
      res.status(400).json({ success: false, message: e.message || 'Failed to create receipt' });
    }
  });

  router.get('/receipts', requirePerm('sales.checkout'), (req, res) => {
    const limit = req.query.limit ? Number(req.query.limit) : 50;
    const offset = req.query.offset ? Number(req.query.offset) : 0;
    const from = req.query.from ? Number(req.query.from) : undefined;
    const to = req.query.to ? Number(req.query.to) : undefined;
    const storeId = (req.query.storeId as string) || undefined;
    const windowed = resolveWindowByPlan(db as any, from, to);
    const data = listReceipts(db as any, { limit, offset, from: windowed.from, to: windowed.to, storeId });
    res.json({ success: true, data, meta: { truncatedByPlan: windowed.truncatedByPlan, plan: windowed.subscription.plan_code } });
  });

  router.get('/receipts/:id', requirePerm('sales.checkout'), (req, res) => {
    const r = getReceiptById(db as any, req.params.id);
    if (!r) return res.status(404).json({ success: false, message: 'Receipt not found' });
    res.json({ success: true, data: r });
  });

  // Refunds (v1: full refund)
  router.post('/refunds', requirePerm('sales.refund'), (req, res) => {
    try {
      const pin = req.headers['x-user-pin'] as string | undefined;
      const user = getUserFromPin(pin || null, db as any);
      const { idempotencyKey, receiptId, reason } = req.body || {};
      const rf = createFullRefund(db as any, { idempotencyKey, receiptId, reason, operatorId: user?.id || null });
      insertAuditLog('REFUND_CREATE', 'refund', rf.id, { receiptId, reason }, user?.id);
      res.status(201).json({ success: true, data: rf });
    } catch (e: any) {
      res.status(400).json({ success: false, message: e.message || 'Refund failed' });
    }
  });

  // Inventory / Stock movements
  router.get('/inventory/items', requirePerm('inventory.adjust'), (req, res) => {
    const limit = req.query.limit ? Number(req.query.limit) : 100;
    const offset = req.query.offset ? Number(req.query.offset) : 0;
    res.json({ success: true, data: listInventoryItems(db as any, { limit, offset }) });
  });

  router.post('/inventory/items', requirePerm('inventory.adjust'), (req, res) => {
    try {
      const item = req.body || {};
      if (!item.id || !item.name) return res.status(400).json({ success: false, message: 'id and name required' });
      upsertInventoryItem(db as any, item);
      insertAuditLog('INVENTORY_UPSERT', 'inventory_item', item.id, { name: item.name }, (req as any).rbacUser?.id);
      res.status(201).json({ success: true });
    } catch (e: any) {
      res.status(400).json({ success: false, message: e.message || 'Failed' });
    }
  });

  router.post('/inventory/adjust', requirePerm('inventory.adjust'), (req, res) => {
    try {
      const pin = req.headers['x-user-pin'] as string | undefined;
      const user = getUserFromPin(pin || null, db as any);
      const { item_id, qty_delta, note } = req.body || {};
      const updated = adjustStock(db as any, { item_id, qty_delta: Number(qty_delta), note, operator_id: user?.id || null });
      insertAuditLog('INVENTORY_ADJUST', 'inventory_item', item_id, { qty_delta, note }, user?.id);
      res.json({ success: true, data: updated });
    } catch (e: any) {
      res.status(400).json({ success: false, message: e.message || 'Adjust failed' });
    }
  });

  router.get('/inventory/movements', requirePerm('inventory.adjust'), (req, res) => {
    const limit = req.query.limit ? Number(req.query.limit) : 200;
    const offset = req.query.offset ? Number(req.query.offset) : 0;
    const itemId = (req.query.itemId as string) || undefined;
    res.json({ success: true, data: listStockMovements(db as any, { limit, offset, itemId }) });
  });

  // Customers / VIP
  router.get('/customers', requirePerm('sales.checkout'), (req, res) => {
    const limit = req.query.limit ? Number(req.query.limit) : 100;
    const offset = req.query.offset ? Number(req.query.offset) : 0;
    const q = (req.query.q as string) || undefined;
    const isAgent = typeof req.query.isAgent === 'string' ? req.query.isAgent === 'true' : undefined;
    res.json({ success: true, data: listCustomers(db as any, { limit, offset, q, isAgent }) });
  });

  router.get('/customers/:id', requirePerm('sales.checkout'), (req, res) => {
    const customer = getCustomerById(db as any, req.params.id);
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
    const walletLedger = listCustomerWalletLedger(db as any, req.params.id, 100);
    res.json({ success: true, data: { ...customer, walletLedger } });
  });

  router.post('/customers', requirePerm('sales.checkout'), (req, res) => {
    try {
      const payload = req.body || {};
      if (!payload.id || !payload.name) return res.status(400).json({ success: false, message: 'id and name required' });
      upsertCustomer(db as any, payload);
      insertAuditLog('CUSTOMER_UPSERT', 'customer', payload.id, { name: payload.name, is_agent: payload.is_agent }, (req as any).rbacUser?.id);
      res.status(201).json({ success: true });
    } catch (e: any) {
      res.status(400).json({ success: false, message: e.message || 'Customer save failed' });
    }
  });

  router.post('/customers/:id/wallet-adjust', requirePerm('sales.checkout'), (req, res) => {
    try {
      const { delta, type, note } = req.body || {};
      const updated = adjustCustomerWallet(db as any, {
        customerId: req.params.id,
        delta: Number(delta || 0),
        type,
        note
      });
      insertAuditLog('CUSTOMER_WALLET_ADJUST', 'customer', req.params.id, { delta, type, note }, (req as any).rbacUser?.id);
      res.json({ success: true, data: updated });
    } catch (e: any) {
      res.status(400).json({ success: false, message: e.message || 'Wallet adjust failed' });
    }
  });

  // Reports / Export
  router.get('/reports/sales-summary', requirePerm('sales.checkout'), (req, res) => {
    const from = req.query.from ? Number(req.query.from) : undefined;
    const to = req.query.to ? Number(req.query.to) : undefined;
    const storeId = (req.query.storeId as string) || undefined;
    const windowed = resolveWindowByPlan(db as any, from, to);
    const data = buildSalesSummary(db as any, { from: windowed.from, to: windowed.to, storeId });
    res.json({ success: true, data, meta: { truncatedByPlan: windowed.truncatedByPlan, plan: windowed.subscription.plan_code } });
  });

  router.get('/reports/receipts.csv', requirePerm('sales.checkout'), (req, res) => {
    const from = req.query.from ? Number(req.query.from) : undefined;
    const to = req.query.to ? Number(req.query.to) : undefined;
    const storeId = (req.query.storeId as string) || undefined;
    const windowed = resolveWindowByPlan(db as any, from, to);
    if (!windowed.policy.canExport) {
      return res.status(403).json({ success: false, message: 'Export requires subscription upgrade' });
    }
    const csv = exportReceiptsCsv(db as any, { from: windowed.from, to: windowed.to, storeId });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="receipts.csv"');
    res.send(csv);
  });

  router.get('/reports/sales-summary.pdf', requirePerm('sales.checkout'), (req, res) => {
    const from = req.query.from ? Number(req.query.from) : undefined;
    const to = req.query.to ? Number(req.query.to) : undefined;
    const storeId = (req.query.storeId as string) || undefined;
    const storeName = (req.query.storeName as string) || undefined;
    const windowed = resolveWindowByPlan(db as any, from, to);
    if (!windowed.policy.canExport) {
      return res.status(403).json({ success: false, message: 'Export requires subscription upgrade' });
    }
    const pdf = exportSalesSummaryPdf(db as any, {
      from: windowed.from,
      to: windowed.to,
      storeId,
      storeName,
      title: 'Ventus Sales Summary'
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="sales-summary.pdf"');
    res.send(pdf);
  });

  // Tax / E-Invoice (paid addon)
  router.get('/tax/summary', requirePerm('sales.checkout'), (req, res) => {
    const from = req.query.from ? Number(req.query.from) : undefined;
    const to = req.query.to ? Number(req.query.to) : undefined;
    const storeId = (req.query.storeId as string) || undefined;
    const windowed = resolveWindowByPlan(db as any, from, to);
    if (!windowed.policy.canUseTaxReports) {
      return res.status(403).json({ success: false, message: 'Tax reports require paid tax add-on' });
    }
    const data = buildTaxSummary(db as any, { from: windowed.from, to: windowed.to, storeId });
    res.json({ success: true, data, meta: { plan: windowed.subscription.plan_code, taxAddon: true } });
  });

  router.get('/tax/einvoice-preview', requirePerm('sales.checkout'), (req, res) => {
    const from = req.query.from ? Number(req.query.from) : undefined;
    const to = req.query.to ? Number(req.query.to) : undefined;
    const storeId = (req.query.storeId as string) || undefined;
    const windowed = resolveWindowByPlan(db as any, from, to);
    if (!windowed.policy.canUseTaxReports) {
      return res.status(403).json({ success: false, message: 'E-Invoice preview requires paid tax add-on' });
    }
    const data = buildEinvoicePreview(db as any, { from: windowed.from, to: windowed.to, storeId });
    res.json({ success: true, data, meta: { plan: windowed.subscription.plan_code, taxAddon: true } });
  });

  // Audit query
  router.get('/audit/logs', requirePerm('audit.view'), (req, res) => {
    const limit = req.query.limit ? Number(req.query.limit) : 200;
    const entityType = (req.query.entityType as string) || undefined;
    const action = (req.query.action as string) || undefined;
    const where: string[] = [];
    const params: any[] = [];
    if (entityType) {
      where.push('entity_type = ?');
      params.push(entityType);
    }
    if (action) {
      where.push('action = ?');
      params.push(action);
    }
    const sql = `
      SELECT * FROM audit_logs
      ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY created_at DESC
      LIMIT ?
    `;
    params.push(limit);
    const rows = db.prepare(sql).all(...params);
    res.json({ success: true, data: rows });
  });

  // Payments (pluggable)
  router.post('/payments/create', requirePerm('payments.manage'), async (req, res) => {
    try {
      const provider = createPaymentProvider(req.body?.provider);
      const result = await provider.createPayment({
        orderId: req.body?.orderId,
        amount: Number(req.body?.amount || 0),
        currency: req.body?.currency || 'MYR',
        subject: req.body?.subject,
        customerRef: req.body?.customerRef
      });
      insertAuditLog('PAYMENT_CREATE', 'payment', result.paymentId, { provider: result.provider, orderId: req.body?.orderId, amount: req.body?.amount }, (req as any).rbacUser?.id);
      res.status(201).json({ success: true, data: result });
    } catch (e: any) {
      res.status(400).json({ success: false, message: e.message || 'Payment create failed' });
    }
  });

  router.get('/payments/:paymentId/status', requirePerm('payments.manage'), async (req, res) => {
    try {
      const provider = createPaymentProvider(req.query.provider as string | undefined);
      const result = await provider.queryPayment(req.params.paymentId);
      res.json({ success: true, data: result });
    } catch (e: any) {
      res.status(400).json({ success: false, message: e.message || 'Payment status failed' });
    }
  });

  router.post('/payments/refund', requirePerm('payments.manage'), async (req, res) => {
    try {
      const provider = createPaymentProvider(req.body?.provider);
      const result = await provider.refundPayment({
        paymentId: req.body?.paymentId,
        amount: Number(req.body?.amount || 0),
        reason: req.body?.reason
      });
      insertAuditLog('PAYMENT_REFUND', 'payment', req.body?.paymentId || 'unknown', { provider: result.provider, amount: req.body?.amount }, (req as any).rbacUser?.id);
      res.status(201).json({ success: true, data: result });
    } catch (e: any) {
      res.status(400).json({ success: false, message: e.message || 'Payment refund failed' });
    }
  });

  // Hardware print (pluggable)
  router.post('/hardware/print/receipt', requirePerm('hardware.print'), async (req, res) => {
    try {
      const provider = createPrintProvider(req.body?.provider);
      const result = await provider.printReceipt({
        receiptId: req.body?.receiptId,
        mode: req.body?.mode || 'browser',
        copies: Number(req.body?.copies || 1),
        target: req.body?.target
      });
      insertAuditLog('PRINT_RECEIPT', 'receipt', req.body?.receiptId || 'unknown', { mode: req.body?.mode || 'browser', provider: result.provider }, (req as any).rbacUser?.id);
      res.status(201).json({ success: true, data: result });
    } catch (e: any) {
      res.status(400).json({ success: false, message: e.message || 'Print failed' });
    }
  });

  // 完成服務：標記 completed + 由佣金引擎計算並落帳（技師/代理）
  router.put('/orders/:id/complete', (req, res) => {
    const orderId = req.params.id;
    const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as any;
    if (!row) return res.status(404).json({ success: false, message: 'Order not found' });

    const items = row.items ? JSON.parse(row.items) : [];
    const subtotal = Number(req.body?.subtotal ?? row.total_price ?? 0) || 0;

    const computed = calculateCommissionsFromOrder({
      id: orderId,
      subtotal,
      items,
      agentId: row.agent_id,
      agentCommissionRate: Number(row.agent_commission_rate ?? 0) || 0,
      agentCommission: Number(row.agent_commission ?? 0) || 0
    });

    db.transaction(() => {
      // Update order status + cache computed commissions
      db.prepare(
        `
        UPDATE orders
        SET status = ?, completed_at = ?, staff_commissions = ?, agent_commission = ?
        WHERE id = ?
      `
      ).run('completed', Date.now(), JSON.stringify(computed.staffCommissions), computed.agentCommission, orderId);

      // Staff earn transactions
      for (const [staffId, amt] of Object.entries(computed.staffCommissions)) {
        const existingTx = db
          .prepare('SELECT id FROM commission_transactions WHERE user_id = ? AND related_id = ? AND type = ?')
          .get(staffId, orderId, 'earn');
        if (existingTx) continue;

        const lastTx = db
          .prepare('SELECT balance FROM commission_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1')
          .get(staffId) as any;
        const currentBalance = lastTx ? lastTx.balance : 0;
        const newBalance = currentBalance + (Number(amt) || 0);

        db.prepare(
          `
          INSERT INTO commission_transactions (id, user_id, user_type, type, amount, balance, related_id, description, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
        ).run(
          `tx-${Date.now()}-${staffId}`,
          staffId,
          'staff',
          'earn',
          Number(amt) || 0,
          newBalance,
          orderId,
          `Staff Commission for Order ${orderId}`,
          Date.now()
        );
      }

      // Agent earn transactions
      if (row.agent_id && computed.agentCommission > 0) {
        const existingAgentTx = db
          .prepare('SELECT id FROM commission_transactions WHERE user_id = ? AND related_id = ? AND type = ?')
          .get(row.agent_id, orderId, 'earn');
        if (!existingAgentTx) {
          const lastAgentTx = db
            .prepare('SELECT balance FROM commission_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1')
            .get(row.agent_id) as any;
          const currentAgentBalance = lastAgentTx ? lastAgentTx.balance : 0;
          const newAgentBalance = currentAgentBalance + Number(computed.agentCommission);

          db.prepare(
            `
            INSERT INTO commission_transactions (id, user_id, user_type, type, amount, balance, related_id, description, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          `
          ).run(
            `tx-agent-${Date.now()}-${row.agent_id}`,
            row.agent_id,
            'agent',
            'earn',
            Number(computed.agentCommission),
            newAgentBalance,
            orderId,
            `Agent Commission for Order ${orderId}`,
            Date.now()
          );
        }
      }
    })();

    insertAuditLog('ORDER_COMPLETE', 'order', orderId, { subtotal, computed });
    res.json({ success: true, data: { orderId, ...computed } });
  });

  // Commissions API
  router.get('/commissions/:userId', (req, res) => {
    const txs = db.prepare('SELECT * FROM commission_transactions WHERE user_id = ? ORDER BY created_at DESC').all(req.params.userId);
    res.json({ success: true, data: txs });
  });

  router.get('/commissions-summary', (req, res) => {
    // Get latest balance for every user
    const summary = db.prepare(`
      SELECT user_id, user_type, balance, created_at 
      FROM commission_transactions 
      WHERE (user_id, created_at) IN (
        SELECT user_id, MAX(created_at) 
        FROM commission_transactions 
        GROUP BY user_id
      )
    `).all();
    res.json({ success: true, data: summary });
  });

  router.post('/commissions/pay', requirePerm('commission.batch_pay'), (req, res) => {
    const { userId, userType, amount, description, operatorId } = req.body;
    
    // Validate amount
    const lastTx = db.prepare('SELECT balance FROM commission_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(userId) as any;
    const currentBalance = lastTx ? lastTx.balance : 0;
    
    if (currentBalance < amount) {
      return res.status(400).json({ success: false, message: 'Insufficient balance' });
    }

    const newBalance = currentBalance - amount;
    const insertTx = db.prepare(`
      INSERT INTO commission_transactions (id, user_id, user_type, type, amount, balance, description, operator_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    insertTx.run(
      `pay-${Date.now()}-${userId}`,
      userId,
      userType,
      'pay',
      -amount,
      newBalance,
      description || 'Commission Payment',
      operatorId,
      Date.now()
    );

    insertAuditLog('COMMISSION_PAY', 'commission', userId, { amount, userType, description }, operatorId);
    res.json({ success: true, balance: newBalance });
  });

  router.post('/commissions/batch-pay', requirePerm('commission.batch_pay'), (req, res) => {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    if (items.length === 0) return res.status(400).json({ success: false, message: 'items is required' });

    try {
      const results: any[] = [];
      db.transaction(() => {
        // pre-check
        for (const it of items) {
          const lastTx = db
            .prepare('SELECT balance FROM commission_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1')
            .get(it.userId) as any;
          const bal = lastTx ? lastTx.balance : 0;
          if (bal < it.amount) throw new Error(`Insufficient balance for ${it.userId}`);
        }

        // apply
        for (const it of items) {
          const lastTx = db
            .prepare('SELECT balance FROM commission_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1')
            .get(it.userId) as any;
          const currentBalance = lastTx ? lastTx.balance : 0;
          const newBalance = currentBalance - it.amount;
          db.prepare(
            `
            INSERT INTO commission_transactions (id, user_id, user_type, type, amount, balance, description, operator_id, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          `
          ).run(
            `pay-${Date.now()}-${it.userId}`,
            it.userId,
            it.userType,
            'pay',
            -it.amount,
            newBalance,
            it.description || 'Commission Payment',
            it.operatorId,
            Date.now()
          );
          results.push({ userId: it.userId, balance: newBalance });
          insertAuditLog('COMMISSION_BATCH_PAY', 'commission', it.userId, { amount: it.amount, userType: it.userType }, it.operatorId);
        }
      })();

      res.json({ success: true, data: results });
    } catch (e: any) {
      res.status(400).json({ success: false, message: e.message || 'Batch pay failed' });
    }
  });

  // Withdrawal Requests API
  router.post('/withdrawals', (req, res) => {
    try {
      const reqData = req.body || {};
      const request = createWithdrawalRequest(db as any, {
        userId: reqData.userId,
        userType: reqData.userType,
        amount: Number(reqData.amount || 0),
        paymentMethod: reqData.paymentMethod,
        accountInfo: reqData.accountInfo,
        remarks: reqData.remarks,
        managerOverride: Boolean(reqData.managerPin && isAdminPin(reqData.managerPin))
      });
      insertAuditLog('WITHDRAWAL_REQUEST', 'withdrawal', request.id, { userId: reqData.userId, userType: reqData.userType, amount: reqData.amount }, reqData.operatorId);
      res.status(201).json({ success: true, data: { ...request } });
    } catch (e: any) {
      const msg = e.message || 'Withdrawal request failed';
      const status = msg.includes('Overdraw') ? 403 : 400;
      res.status(status).json({ success: false, message: msg });
    }
  });

  router.get('/withdrawals', (req, res) => {
    const requests = db.prepare('SELECT * FROM withdrawal_requests ORDER BY request_time DESC').all();
    res.json({ success: true, data: requests });
  });

  router.patch('/withdrawals/:id', requirePerm('withdrawal.process'), (req, res) => {
    const { status, processedBy, rejectReason } = req.body;
    const requestId = req.params.id;

    const request = db.prepare('SELECT * FROM withdrawal_requests WHERE id = ?').get(requestId) as any;
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    if (request.status !== 'pending') return res.status(400).json({ success: false, message: 'Request already processed' });

    const result = processWithdrawalRequest(db as any, {
      requestId,
      status,
      processedBy,
      rejectReason
    });

    insertAuditLog('WITHDRAWAL_PROCESS', 'withdrawal', requestId, { status, processedBy, rejectReason });
    res.json({ success: true, data: result });
  });

  // Shifts API
  router.get('/shifts/current', (req, res) => {
    try {
      const shift = db.prepare('SELECT * FROM shifts WHERE status = ? ORDER BY opening_time DESC LIMIT 1').get('open') as any;
      if (!shift) return res.json({ success: true, data: null });
      const logs = db.prepare('SELECT amount FROM cash_log WHERE shift_id = ?').all(shift.id) as any[];
      const cashActionsTotal = logs.reduce((sum, log) => sum + log.amount, 0);
      const orders = db.prepare('SELECT total_price FROM orders WHERE timestamp >= ? AND is_void = 0 AND is_hold = 0').all(shift.opening_time) as any[];
      const salesTotal = orders.reduce((sum, order) => sum + order.total_price, 0);
      const expectedCash = shift.opened_cash + salesTotal + cashActionsTotal;
      res.json({ success: true, data: { ...shift, expectedCash } });
    } catch (error) {
      console.error('API Error [/api/shifts/current]:', error);
      res.status(500).json({ success: false, error: 'Shift lookup failed' });
    }
  });

  router.post('/shifts/open', requirePerm('shift.open'), (req, res) => {
    try {
      const { openedBy, openedCash } = req.body;
      const shiftId = `SFT-${Date.now()}`;
      db.prepare('INSERT INTO shifts (id, opened_by, opening_time, opened_cash, status) VALUES (?, ?, ?, ?, ?)').run(shiftId, openedBy, Date.now(), openedCash, 'open');
      insertAuditLog('SHIFT_OPEN', 'shift', shiftId, { openedBy, openedCash }, openedBy);
      res.json({ success: true, data: { id: shiftId } });
    } catch (error) {
      console.error('API Error [/api/shifts/open]:', error);
      res.status(500).json({ success: false, error: 'Failed to open shift' });
    }
  });

  router.post('/shifts/cash-action', (req, res) => {
    const { shiftId, type, amount, description, operatorId } = req.body;
    const id = `CSH-${Date.now()}`;
    db.prepare('INSERT INTO cash_log (id, shift_id, type, amount, description, timestamp, operator_id) VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, shiftId, type, amount, description, Date.now(), operatorId);
    insertAuditLog('SHIFT_CASH_ACTION', 'shift', shiftId, { type, amount, description }, operatorId);
    res.json({ success: true });
  });

  router.post('/shifts/close', requirePerm('shift.close'), (req, res) => {
    try {
      const { shiftId, actualCash, expectedCash } = req.body;

      // 關班檢查：仍有 pending/in_progress 訂單不可關班
      const openOrders = countOpenOrdersByStatus(db as any);
      const pendingRefundsRow = db.prepare('SELECT COUNT(1) AS c FROM withdrawal_requests WHERE status = ?').get('pending') as any;
      const pendingRefunds = Number(pendingRefundsRow?.c || 0);
      const guard = getShiftCloseGuards({
        openOrders,
        pendingRefunds,
        expectedCash: Number(expectedCash || 0),
        actualCash: Number(actualCash || 0)
      });
      if (!guard.canClose) {
        return res.status(400).json({ success: false, message: `Cannot close shift: ${guard.reasons.join('; ')}`, data: guard });
      }

      db.prepare('UPDATE shifts SET status = ?, closing_time = ?, actual_cash = ?, expected_cash = ? WHERE id = ?').run('closed', Date.now(), actualCash, expectedCash, shiftId);
      insertAuditLog('SHIFT_CLOSE', 'shift', shiftId, { actualCash, expectedCash, cashDiff: guard.cashDiff });
      res.json({ success: true });
    } catch (error) {
      console.error('API Error [/api/shifts/close]:', error);
      res.status(500).json({ success: false, error: 'Failed to close shift' });
    }
  });

  router.get('/shifts/:shiftId/logs', (req, res) => {
    const logs = db.prepare('SELECT * FROM cash_log WHERE shift_id = ? ORDER BY timestamp DESC').all(req.params.shiftId);
    res.json({ success: true, data: logs });
  });

  router.get('/shifts/history', (req, res) => {
    const shifts = db.prepare('SELECT * FROM shifts ORDER BY opening_time DESC LIMIT 100').all();
    res.json({ success: true, data: shifts });
  });

  app.use('/api', router);

  // Vite middleware setup
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Ventus POS API Server running on http://localhost:${PORT}`);
    console.log(`API Endpoints available at http://localhost:${PORT}/api/health`);
  });
}

startServer().catch((err) => {
  console.error('Critical Server Failure:', err);
  process.exit(1);
});
