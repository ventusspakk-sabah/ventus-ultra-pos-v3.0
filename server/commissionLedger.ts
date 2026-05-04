import { isOverdraw } from './withdrawalLogic';

export function createWithdrawalRequest(
  db: any,
  input: {
    userId: string;
    userType: string;
    amount: number;
    paymentMethod?: string;
    accountInfo?: string;
    remarks?: string;
    managerOverride?: boolean;
  }
) {
  const lastTx = db.prepare('SELECT balance FROM commission_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(input.userId) as any;
  const currentBalance = lastTx ? Number(lastTx.balance) : 0;
  if (isOverdraw(currentBalance, input.amount) && !input.managerOverride) {
    throw new Error('Overdraw requires admin override');
  }

  const request = {
    id: `WDR-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    user_id: input.userId,
    user_type: input.userType,
    amount: Number(input.amount || 0),
    status: 'pending',
    request_time: Date.now(),
    payment_method: input.paymentMethod || null,
    account_info: input.accountInfo || null,
    remarks: input.remarks || null
  };

  db.prepare(
    `
    INSERT INTO withdrawal_requests (id, user_id, user_type, amount, status, request_time, payment_method, account_info, remarks)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `
  ).run(
    request.id,
    request.user_id,
    request.user_type,
    request.amount,
    request.status,
    request.request_time,
    request.payment_method,
    request.account_info,
    request.remarks
  );

  return request;
}

export function processWithdrawalRequest(
  db: any,
  input: { requestId: string; status: 'approved' | 'rejected'; processedBy: string; rejectReason?: string }
) {
  const request = db.prepare('SELECT * FROM withdrawal_requests WHERE id = ?').get(input.requestId) as any;
  if (!request) throw new Error('Request not found');
  if (request.status !== 'pending') throw new Error('Request already processed');

  db.transaction(() => {
    if (input.status === 'approved') {
      const lastTx = db.prepare('SELECT balance FROM commission_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(request.user_id) as any;
      const currentBalance = lastTx ? Number(lastTx.balance) : 0;
      const newBalance = currentBalance - Number(request.amount);
      db.prepare(
        `
        INSERT INTO commission_transactions (id, user_id, user_type, type, amount, balance, related_id, description, operator_id, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `
      ).run(
        `tx-wdr-${request.id}`,
        request.user_id,
        request.user_type,
        'withdraw_approve',
        -Number(request.amount),
        newBalance,
        request.id,
        `Withdrawal Approved: ${request.id}`,
        input.processedBy,
        Date.now()
      );
      db.prepare('UPDATE withdrawal_requests SET status = ?, approved_time = ?, processed_by = ? WHERE id = ?').run('approved', Date.now(), input.processedBy, request.id);
    } else {
      db.prepare('UPDATE withdrawal_requests SET status = ?, reject_reason = ?, processed_by = ? WHERE id = ?').run('rejected', input.rejectReason || null, input.processedBy, request.id);
    }
  })();

  return db.prepare('SELECT * FROM withdrawal_requests WHERE id = ?').get(request.id);
}

