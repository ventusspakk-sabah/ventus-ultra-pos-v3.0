export type PaymentCreateInput = {
  orderId: string;
  amount: number;
  currency?: string;
  subject?: string;
  customerRef?: string;
};

export type PaymentCreateResult = {
  provider: string;
  paymentId: string;
  status: 'pending' | 'paid' | 'failed';
  qrCode?: string;
  checkoutUrl?: string;
  raw?: any;
};

export type PaymentRefundInput = {
  paymentId: string;
  amount: number;
  reason?: string;
};

export type PaymentRefundResult = {
  provider: string;
  refundId: string;
  status: 'success' | 'failed' | 'pending';
  raw?: any;
};

export interface PaymentProvider {
  readonly name: string;
  createPayment(input: PaymentCreateInput): Promise<PaymentCreateResult>;
  queryPayment(paymentId: string): Promise<{ status: 'pending' | 'paid' | 'failed'; raw?: any }>;
  refundPayment(input: PaymentRefundInput): Promise<PaymentRefundResult>;
}

