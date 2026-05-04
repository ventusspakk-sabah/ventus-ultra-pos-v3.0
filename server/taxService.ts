export function buildTaxSummary(db: any, opts: { from?: number; to?: number; storeId?: string }) {
  const where: string[] = [];
  const params: any[] = [];
  if (opts.from) {
    where.push('created_at >= ?');
    params.push(Number(opts.from));
  }
  if (opts.to) {
    where.push('created_at <= ?');
    params.push(Number(opts.to));
  }
  if (opts.storeId) {
    where.push('store_id = ?');
    params.push(opts.storeId);
  }

  const sql = `
    SELECT * FROM receipts
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY created_at DESC
  `;
  const receipts = db.prepare(sql).all(...params) as any[];
  const taxableSales = receipts.reduce((sum, r) => sum + (Number(r.total || 0) || 0), 0);
  const taxAmount = receipts.reduce((sum, r) => sum + (Number(r.tax || 0) || 0), 0);
  return {
    invoiceCount: receipts.length,
    taxableSales,
    taxAmount,
    currency: 'MYR'
  };
}

export function buildEinvoicePreview(db: any, opts: { from?: number; to?: number; storeId?: string }) {
  const where: string[] = [];
  const params: any[] = [];
  if (opts.from) {
    where.push('created_at >= ?');
    params.push(Number(opts.from));
  }
  if (opts.to) {
    where.push('created_at <= ?');
    params.push(Number(opts.to));
  }
  if (opts.storeId) {
    where.push('store_id = ?');
    params.push(opts.storeId);
  }

  const sql = `
    SELECT * FROM receipts
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY created_at DESC
  `;
  const receipts = db.prepare(sql).all(...params) as any[];
  return receipts.map((r: any) => ({
    receipt_id: r.id,
    order_id: r.order_id,
    invoice_date: new Date(Number(r.created_at)).toISOString(),
    seller_store_id: r.store_id,
    buyer_name: 'Walk-in Customer',
    total_excluding_tax: Number(r.subtotal || 0),
    tax_amount: Number(r.tax || 0),
    total_including_tax: Number(r.total || 0),
    currency: 'MYR'
  }));
}

