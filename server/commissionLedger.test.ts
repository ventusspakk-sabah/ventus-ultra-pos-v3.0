import { describe, expect, it } from 'vitest';
import Database from 'better-sqlite3';
import { createWithdrawalRequest, processWithdrawalRequest } from './commissionLedger';

describe('commission ledger', () => {
  it('應建立提現申請並在批准後扣減餘額', () => {
    const db = new Database(':memory:');
    db.exec(`
      CREATE TABLE commission_transactions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        user_type TEXT NOT NULL,
        type TEXT NOT NULL,
        amount REAL NOT NULL,
        balance REAL NOT NULL,
        related_id TEXT,
        description TEXT,
        operator_id TEXT,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE withdrawal_requests (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        user_type TEXT NOT NULL,
        amount REAL NOT NULL,
        status TEXT NOT NULL,
        request_time INTEGER NOT NULL,
        approved_time INTEGER,
        reject_reason TEXT,
        payment_method TEXT,
        account_info TEXT,
        processed_by TEXT,
        remarks TEXT
      );
    `);

    db.prepare(
      'INSERT INTO commission_transactions (id, user_id, user_type, type, amount, balance, related_id, description, operator_id, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)'
    ).run('tx1', 'S1', 'staff', 'earn', 50, 50, 'o1', 'earn', null, 1);

    const request = createWithdrawalRequest(db as any, {
      userId: 'S1',
      userType: 'staff',
      amount: 20,
      paymentMethod: 'cash',
      accountInfo: 'test',
      remarks: 'test'
    });
    expect(request.status).toBe('pending');

    const result = processWithdrawalRequest(db as any, {
      requestId: request.id,
      status: 'approved',
      processedBy: 'ADMIN1'
    });
    expect(result.status).toBe('approved');

    const last = db.prepare('SELECT balance FROM commission_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get('S1') as any;
    expect(last.balance).toBe(30);
  });
});

