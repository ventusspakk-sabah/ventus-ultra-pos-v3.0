export function createMoneyFlowRecord(input: any, currentUser: any, currentStore: any) {
  return {
    id: `MF-${Date.now()}`,
    type: input.type,
    category: input.category,
    amount: Number(input.amount || 0),
    paymentStatus: input.paymentStatus || 'UNPAID',
    payerName: input.payerName || '',
    payeeName: input.payeeName || '',
    referenceNo: input.referenceNo || '',
    note: input.note || '',
    paidAt: input.paidAt || null,
    attachments: input.attachments || [],
    createdAt: new Date().toISOString(),
    createdBy: currentUser?.name || 'System',
    createdById: currentUser?.id || 'SYSTEM',
    store_id: currentStore?.id || null,
    storeName: currentStore?.name || '',
    ...verifyMoneyFlowRecord(input)
  };
}

export function verifyMoneyFlowRecord(record: any) {
  const notes: string[] = [];
  const amount = Number(record.amount || 0);
  const attachments = record.attachments || [];
  const paymentStatus = String(record.paymentStatus || 'UNPAID').toUpperCase();

  if (amount <= 0) notes.push('金額必須大於 0');
  if ((paymentStatus === 'PAID' || paymentStatus === 'PARTIAL') && attachments.length === 0) {
    notes.push('缺少憑證照片');
  }
  if ((paymentStatus === 'PAID' || paymentStatus === 'PARTIAL') && !record.referenceNo) {
    notes.push('付款參考號為空');
  }
  if (paymentStatus === 'PAID' && !record.paidAt) {
    notes.push('付款日期未記錄');
  }

  const verificationStatus =
    amount <= 0
      ? 'MISMATCH'
      : notes.length === 0
        ? 'MATCHED'
        : 'NEEDS_REVIEW';

  return {
    verificationStatus,
    verificationNotes: notes,
    detectedAmount: amount > 0 ? amount : null,
    detectedReference: record.referenceNo || '',
    detectedDate: record.paidAt || null
  };
}

export function buildMoneyFlowTimeline(record: any) {
  const timeline = [
    { type: 'CREATED', label: '已建立', at: record.createdAt || null }
  ];

  if ((record.attachments || []).length > 0) {
    timeline.push({ type: 'EVIDENCE', label: '已附憑證', at: record.createdAt || null });
  }
  if (record.paidAt) {
    timeline.push({ type: 'PAID', label: '已付款', at: record.paidAt });
  }
  if (record.verificationStatus) {
    timeline.push({ type: 'VERIFIED', label: '已校驗', at: record.paidAt || record.createdAt || null });
  }

  return timeline;
}
