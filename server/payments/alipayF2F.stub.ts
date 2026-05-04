import type { PaymentCreateInput, PaymentCreateResult, PaymentProvider, PaymentRefundInput, PaymentRefundResult } from './provider';

export class AlipayF2FStubProvider implements PaymentProvider {
  readonly name = 'alipay_f2f_stub';

  async createPayment(input: PaymentCreateInput): Promise<PaymentCreateResult> {
    const paymentId = `ALP-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    return {
      provider: this.name,
      paymentId,
      status: 'pending',
      qrCode: `alipay://stub/pay?paymentId=${encodeURIComponent(paymentId)}&amount=${encodeURIComponent(String(input.amount))}`,
      raw: {
        orderId: input.orderId,
        amount: input.amount,
        subject: input.subject || 'Ventus POS Payment'
      }
    };
  }

  async queryPayment(_paymentId: string): Promise<{ status: 'pending' | 'paid' | 'failed'; raw?: any }> {
    return {
      status: 'paid',
      raw: { simulated: true }
    };
  }

  async refundPayment(input: PaymentRefundInput): Promise<PaymentRefundResult> {
    return {
      provider: this.name,
      refundId: `ALR-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      status: 'success',
      raw: {
        paymentId: input.paymentId,
        amount: input.amount,
        reason: input.reason || null,
        simulated: true
      }
    };
  }
}

