import { describe, expect, it } from 'vitest';
import { createPaymentProvider } from './providerFactory';

describe('payment provider factory', () => {
  it('應回傳可用的 stub provider 並可建立/查詢/退款', async () => {
    const provider = createPaymentProvider('alipay_f2f_stub');
    const created = await provider.createPayment({ orderId: 'o1', amount: 123.45, subject: 'Test' });
    expect(created.provider).toBe('alipay_f2f_stub');
    expect(created.status).toBe('pending');
    expect(created.paymentId).toContain('ALP-');

    const queried = await provider.queryPayment(created.paymentId);
    expect(queried.status).toBe('paid');

    const refunded = await provider.refundPayment({ paymentId: created.paymentId, amount: 123.45, reason: 'test' });
    expect(refunded.status).toBe('success');
  });
});

