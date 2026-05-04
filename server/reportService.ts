function toCsvRow(cols: Array<string | number | null | undefined>) {
  return cols
    .map((c) => {
      const s = c === null || c === undefined ? '' : String(c);
      const escaped = s.replace(/"/g, '""');
      return `"${escaped}"`;
    })
    .join(',');
}

function escapePdfText(input: string) {
  return input
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, '?');
}

function buildSimplePdf(lines: string[]) {
  const contentLines = ['BT', '/F1 12 Tf'];
  let y = 780;
  for (const line of lines) {
    contentLines.push(`1 0 0 1 50 ${y} Tm (${escapePdfText(line)}) Tj`);
    y -= 20;
  }
  contentLines.push('ET');
  const content = contentLines.join('\n');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj',
    '2 0 obj\n<< /Type /Pages /Count 1 /Kids [3 0 R] >>\nendobj',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj',
    `5 0 obj\n<< /Length ${Buffer.byteLength(content, 'latin1')} >>\nstream\n${content}\nendstream\nendobj`
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'latin1'));
    pdf += `${obj}\n`;
  }
  const xrefOffset = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf, 'latin1');
}

export function buildSalesSummary(db: any, opts: { from?: number; to?: number; storeId?: string }) {
  const from = opts.from ? Number(opts.from) : null;
  const to = opts.to ? Number(opts.to) : null;

  const where: string[] = [];
  const params: any[] = [];
  if (from) {
    where.push('created_at >= ?');
    params.push(from);
  }
  if (to) {
    where.push('created_at <= ?');
    params.push(to);
  }
  if (opts.storeId) {
    where.push('store_id = ?');
    params.push(opts.storeId);
  }

  const receipts = db
    .prepare(`SELECT * FROM receipts ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC`)
    .all(...params) as any[];

  const refunds = db
    .prepare(
      `SELECT * FROM refund_receipts ${
        where.length ? `WHERE ${where.map((w) => w.replace('created_at', 'created_at')).join(' AND ')}` : ''
      } ORDER BY created_at DESC`
    )
    .all(...params) as any[];

  const totalSales = receipts.reduce((s, r) => s + (Number(r.total || 0) || 0), 0);
  const totalRefunds = refunds.reduce((s, r) => s + (Number(r.refund_total || 0) || 0), 0);
  const netSales = totalSales - totalRefunds;

  const paymentBreakdown: Record<string, number> = {};
  for (const r of receipts) {
    try {
      const lines = JSON.parse(r.payments_json || '[]') as any[];
      for (const l of lines) {
        const method = String(l.method || l.type || 'UNKNOWN');
        paymentBreakdown[method] = (paymentBreakdown[method] || 0) + (Number(l.amt || l.amount || 0) || 0);
      }
    } catch {
      // ignore
    }
  }

  return { totalSales, totalRefunds, netSales, receiptCount: receipts.length, refundCount: refunds.length, paymentBreakdown };
}

export function exportReceiptsCsv(db: any, opts: { from?: number; to?: number; storeId?: string }) {
  const from = opts.from ? Number(opts.from) : null;
  const to = opts.to ? Number(opts.to) : null;

  const where: string[] = [];
  const params: any[] = [];
  if (from) {
    where.push('created_at >= ?');
    params.push(from);
  }
  if (to) {
    where.push('created_at <= ?');
    params.push(to);
  }
  if (opts.storeId) {
    where.push('store_id = ?');
    params.push(opts.storeId);
  }

  const receipts = db
    .prepare(`SELECT * FROM receipts ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC`)
    .all(...params) as any[];

  const header = toCsvRow(['receipt_id', 'order_id', 'total', 'created_at', 'payments']);
  const rows = receipts.map((r) =>
    toCsvRow([r.id, r.order_id, r.total, new Date(Number(r.created_at)).toISOString(), r.payments_json || '[]'])
  );
  return [header, ...rows].join('\n');
}

export function exportSalesSummaryPdf(
  db: any,
  opts: { from?: number; to?: number; storeId?: string; title?: string; storeName?: string }
) {
  const summary = buildSalesSummary(db, opts);
  const lines = [
    opts.title || 'Ventus Sales Summary',
    `Store: ${opts.storeName || opts.storeId || 'All Stores'}`,
    `Period From: ${opts.from ? new Date(opts.from).toISOString() : 'All Time'}`,
    `Period To: ${opts.to ? new Date(opts.to).toISOString() : 'Now'}`,
    '',
    `Total Sales: RM ${summary.totalSales.toFixed(2)}`,
    `Total Refunds: RM ${summary.totalRefunds.toFixed(2)}`,
    `Net Sales: RM ${summary.netSales.toFixed(2)}`,
    `Receipt Count: ${summary.receiptCount}`,
    `Refund Count: ${summary.refundCount}`,
    '',
    'Payment Breakdown:'
  ];

  for (const [method, amount] of Object.entries(summary.paymentBreakdown)) {
    lines.push(`- ${method}: RM ${Number(amount).toFixed(2)}`);
  }

  return buildSimplePdf(lines);
}
