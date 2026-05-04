import { describe, expect, it } from 'vitest';
import { buildReceiptsCsvFilename, buildReceiptsCsvUrl, buildSalesSummaryPdfFilename, buildSalesSummaryPdfUrl } from './reportApi';

describe('reportApi', () => {
  it('應建立帶日期區間的 receipts csv 檔名', () => {
    const from = new Date('2026-05-01T00:00:00Z').getTime();
    const to = new Date('2026-05-31T23:59:59Z').getTime();
    const name = buildReceiptsCsvFilename({ from, to });
    expect(name).toBe('receipts-20260501-20260531.csv');
  });

  it('應建立帶查詢參數的 csv url', () => {
    const url = buildReceiptsCsvUrl({ from: 100, to: 200 });
    expect(url).toContain('/api/reports/receipts.csv');
    expect(url).toContain('from=100');
    expect(url).toContain('to=200');
  });

  it('應建立 sales summary pdf 檔名與 url', () => {
    const from = new Date('2026-05-01T00:00:00Z').getTime();
    const to = new Date('2026-05-31T23:59:59Z').getTime();
    const name = buildSalesSummaryPdfFilename({ from, to });
    const url = buildSalesSummaryPdfUrl({ from, to, storeId: 'STORE-001', storeName: 'Ventus KL HQ' });
    expect(name).toBe('sales-summary-20260501-20260531.pdf');
    expect(url).toContain('/api/reports/sales-summary.pdf');
    expect(url).toContain('storeId=STORE-001');
  });
});
