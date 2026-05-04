import type { PaymentProvider } from './provider';
import { AlipayF2FStubProvider } from './alipayF2F.stub';

export function createPaymentProvider(name?: string): PaymentProvider {
  const key = (name || process.env.PAYMENT_PROVIDER || 'alipay_f2f_stub').toLowerCase();
  switch (key) {
    case 'alipay_f2f_stub':
    default:
      return new AlipayF2FStubProvider();
  }
}

