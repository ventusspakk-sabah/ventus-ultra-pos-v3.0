export function ensureIdentityTables(db: any) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS merchants (
      id TEXT PRIMARY KEY,
      business_name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS stores (
      id TEXT PRIMARY KEY,
      merchant_id TEXT NOT NULL,
      name TEXT NOT NULL,
      code TEXT,
      is_main INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS employee_accounts (
      id TEXT PRIMARY KEY,
      merchant_id TEXT NOT NULL,
      store_id TEXT,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      pin TEXT,
      can_login INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);
}

export function bootstrapMerchant(
  db: any,
  payload: { businessName: string; adminName: string; adminPin: string }
) {
  const now = Date.now();
  const merchant = {
    id: `MRC-${now}`,
    business_name: payload.businessName,
    status: 'active',
    created_at: now,
    updated_at: now
  };
  const store = {
    id: `STR-${now}`,
    merchant_id: merchant.id,
    name: `${payload.businessName} Main Store`,
    code: 'MAIN',
    is_main: 1,
    created_at: now,
    updated_at: now
  };
  const admin = {
    id: `EMP-${now}`,
    merchant_id: merchant.id,
    store_id: store.id,
    name: payload.adminName,
    role: 'Admin',
    pin: payload.adminPin,
    can_login: 1,
    status: 'active',
    created_at: now,
    updated_at: now
  };

  db.transaction(() => {
    db.prepare('INSERT INTO merchants (id, business_name, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?)').run(
      merchant.id,
      merchant.business_name,
      merchant.status,
      merchant.created_at,
      merchant.updated_at
    );
    db.prepare('INSERT INTO stores (id, merchant_id, name, code, is_main, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
      store.id,
      store.merchant_id,
      store.name,
      store.code,
      store.is_main,
      store.created_at,
      store.updated_at
    );
    db.prepare(
      'INSERT INTO employee_accounts (id, merchant_id, store_id, name, role, pin, can_login, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      admin.id,
      admin.merchant_id,
      admin.store_id,
      admin.name,
      admin.role,
      admin.pin,
      admin.can_login,
      admin.status,
      admin.created_at,
      admin.updated_at
    );
  })();

  return { merchant, store, admin };
}

export function createStore(
  db: any,
  payload: { merchantId: string; name: string; code?: string | null; isMain?: boolean }
) {
  const now = Date.now();
  const row = {
    id: `STR-${now}-${Math.random().toString(16).slice(2)}`,
    merchant_id: payload.merchantId,
    name: payload.name,
    code: payload.code || null,
    is_main: payload.isMain ? 1 : 0,
    created_at: now,
    updated_at: now
  };

  if (row.is_main) {
    db.prepare('UPDATE stores SET is_main = 0 WHERE merchant_id = ?').run(payload.merchantId);
  }

  db.prepare('INSERT INTO stores (id, merchant_id, name, code, is_main, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    row.id,
    row.merchant_id,
    row.name,
    row.code,
    row.is_main,
    row.created_at,
    row.updated_at
  );
  return row;
}

export function listStores(db: any, merchantId: string) {
  return db.prepare('SELECT * FROM stores WHERE merchant_id = ? ORDER BY is_main DESC, created_at ASC').all(merchantId);
}

export function upsertEmployeeAccount(
  db: any,
  payload: { merchantId: string; storeId?: string | null; name: string; role: string; pin?: string | null; canLogin?: boolean; employeeId?: string },
  policy: { canCreateStaffLogin?: boolean }
) {
  const now = Date.now();
  const canLogin = Boolean(payload.canLogin && policy.canCreateStaffLogin);
  const pin = canLogin ? payload.pin || null : null;

  if (payload.employeeId) {
    db.prepare(
      `
      UPDATE employee_accounts
      SET store_id = ?, name = ?, role = ?, pin = ?, can_login = ?, updated_at = ?
      WHERE id = ? AND merchant_id = ?
    `
    ).run(payload.storeId || null, payload.name, payload.role, pin, canLogin ? 1 : 0, now, payload.employeeId, payload.merchantId);
    return db.prepare('SELECT * FROM employee_accounts WHERE id = ?').get(payload.employeeId);
  }

  const row = {
    id: `EMP-${now}-${Math.random().toString(16).slice(2)}`,
    merchant_id: payload.merchantId,
    store_id: payload.storeId || null,
    name: payload.name,
    role: payload.role,
    pin,
    can_login: canLogin ? 1 : 0,
    status: 'active',
    created_at: now,
    updated_at: now
  };
  db.prepare(
    'INSERT INTO employee_accounts (id, merchant_id, store_id, name, role, pin, can_login, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(row.id, row.merchant_id, row.store_id, row.name, row.role, row.pin, row.can_login, row.status, row.created_at, row.updated_at);
  return row;
}

export function listEmployeeAccounts(db: any, merchantId: string) {
  return db.prepare('SELECT * FROM employee_accounts WHERE merchant_id = ? ORDER BY created_at ASC').all(merchantId);
}

export function getMerchantProfile(db: any) {
  const merchant = db.prepare('SELECT * FROM merchants ORDER BY created_at ASC LIMIT 1').get();
  const stores = merchant ? listStores(db, merchant.id) : [];
  const store = stores.find((s: any) => Number(s.is_main) === 1) || stores[0] || null;
  return { merchant, store, stores };
}
