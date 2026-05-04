import { describe, expect, it } from 'vitest';
import { buildMoneyFlowTimeline, createMoneyFlowRecord, verifyMoneyFlowRecord } from './paymentTracking';

describe('paymentTracking', () => {
  it('creates a pay in record with store and operator context', () => {
    const record = createMoneyFlowRecord(
      {
        type: 'PAY_IN',
        category: 'CUSTOMER_SETTLEMENT',
        amount: 120,
        paymentStatus: 'PAID',
        payerName: 'Alice',
        referenceNo: 'TNG-001',
        paidAt: '2026-05-03T10:00:00.000Z',
        attachments: [{ id: 'A1', name: 'receipt.jpg', mimeType: 'image/jpeg' }]
      },
      { id: 'U1', name: 'Cashier' },
      { id: 'STORE-001', name: 'KL' }
    );

    expect(record.type).toBe('PAY_IN');
    expect(record.store_id).toBe('STORE-001');
    expect(record.createdBy).toBe('Cashier');
  });

  it('marks paid record without evidence as needs review', () => {
    const result = verifyMoneyFlowRecord({
      amount: 88,
      paymentStatus: 'PAID',
      referenceNo: 'ABC-1',
      paidAt: '2026-05-03T10:00:00.000Z',
      attachments: []
    });

    expect(result.verificationStatus).toBe('NEEDS_REVIEW');
  });

  it('marks complete paid record as matched', () => {
    const result = verifyMoneyFlowRecord({
      amount: 88,
      paymentStatus: 'PAID',
      referenceNo: 'ABC-1',
      paidAt: '2026-05-03T10:00:00.000Z',
      attachments: [{ id: 'A1', name: 'receipt.jpg', mimeType: 'image/jpeg' }]
    });

    expect(result.verificationStatus).toBe('MATCHED');
  });

  it('builds a traceable timeline', () => {
    const timeline = buildMoneyFlowTimeline({
      createdAt: '2026-05-03T10:00:00.000Z',
      paidAt: '2026-05-03T11:00:00.000Z',
      attachments: [{ id: 'A1', name: 'receipt.jpg' }],
      verificationStatus: 'MATCHED'
    });

    expect(timeline.map((x: any) => x.type)).toEqual(['CREATED', 'EVIDENCE', 'PAID', 'VERIFIED']);
  });
});
