export function ensureCustomerTables(db: any) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      wallet_balance REAL NOT NULL DEFAULT 0,
      points_balance REAL NOT NULL DEFAULT 0,
      referred_by TEXT,
      is_agent INTEGER NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customer_wallet_ledger (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      balance REAL NOT NULL,
      note TEXT,
      created_at INTEGER NOT NULL
    );
  `);
}

export function upsertCustomer(
  db: any,
  customer: { id: string; name: string; phone?: string; email?: string; wallet_balance?: number; points_balance?: number; referred_by?: string | null; is_agent?: number }
) {
  const existing = db.prepare('SELECT id FROM customers WHERE id = ?').get(customer.id);
  if (existing) {
    db.prepare(
      `
      UPDATE customers
      SET name = COALESCE(?, name),
          phone = COALESCE(?, phone),
          email = COALESCE(?, email),
          wallet_balance = COALESCE(?, wallet_balance),
          points_balance = COALESCE(?, points_balance),
          referred_by = COALESCE(?, referred_by),
          is_agent = COALESCE(?, is_agent),
          updated_at = ?
      WHERE id = ?
    `
    ).run(
      customer.name ?? null,
      customer.phone ?? null,
      customer.email ?? null,
      customer.wallet_balance ?? null,
      customer.points_balance ?? null,
      customer.referred_by ?? null,
      customer.is_agent ?? null,
      Date.now(),
      customer.id
    );
  } else {
    db.prepare(
      `
      INSERT INTO customers (id, name, phone, email, wallet_balance, points_balance, referred_by, is_agent, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `
    ).run(
      customer.id,
      customer.name,
      customer.phone || null,
      customer.email || null,
      Number(customer.wallet_balance || 0),
      Number(customer.points_balance || 0),
      customer.referred_by || null,
      Number(customer.is_agent || 0),
      Date.now()
    );
  }
}

export function getCustomerById(db: any, id: string) {
  return db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
}

export function listCustomers(db: any, opts: { limit?: number; offset?: number; q?: string; isAgent?: boolean } = {}) {
  const limit = Math.min(200, Math.max(1, Number(opts.limit || 100)));
  const offset = Math.max(0, Number(opts.offset || 0));
  const where: string[] = [];
  const params: any[] = [];

  if (opts.q) {
    where.push('(name LIKE ? OR phone LIKE ? OR email LIKE ?)');
    params.push(`%${opts.q}%`, `%${opts.q}%`, `%${opts.q}%`);
  }
  if (typeof opts.isAgent === 'boolean') {
    where.push('is_agent = ?');
    params.push(opts.isAgent ? 1 : 0);
  }

  const sql = `
    SELECT * FROM customers
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY updated_at DESC
    LIMIT ? OFFSET ?
  `;
  params.push(limit, offset);
  return db.prepare(sql).all(...params);
}

export function adjustCustomerWallet(
  db: any,
  payload: { customerId: string; delta: number; type: 'topup' | 'spend' | 'refund' | 'adjust'; note?: string }
) {
  const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(payload.customerId) as any;
  if (!customer) throw new Error('customer not found');
  const nextBalance = Number(customer.wallet_balance || 0) + Number(payload.delta || 0);
  const ledgerId = `CWL-${Date.now()}-${Math.random().toString(16).slice(2)}`;

  db.transaction(() => {
    db.prepare('UPDATE customers SET wallet_balance = ?, updated_at = ? WHERE id = ?').run(nextBalance, Date.now(), payload.customerId);
    db.prepare(
      `
      INSERT INTO customer_wallet_ledger (id, customer_id, type, amount, balance, note, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `
    ).run(ledgerId, payload.customerId, payload.type, Number(payload.delta || 0), nextBalance, payload.note || null, Date.now());
  })();

  return db.prepare('SELECT * FROM customers WHERE id = ?').get(payload.customerId);
}

export function listCustomerWalletLedger(db: any, customerId: string, limit = 100) {
  return db
    .prepare('SELECT * FROM customer_wallet_ledger WHERE customer_id = ? ORDER BY created_at DESC LIMIT ?')
    .all(customerId, Math.min(200, Math.max(1, Number(limit || 100))));
}
