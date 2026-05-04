function formatDatePart(ts?: number) {
  if (!ts) return 'all';
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${y}${m}${day}`;
}

export function buildReceiptsCsvFilename(params?: { from?: number; to?: number }) {
  const from = formatDatePart(params?.from);
  const to = formatDatePart(params?.to);
  return `receipts-${from}-${to}.csv`;
}

export function buildReceiptsCsvUrl(params?: { from?: number; to?: number }) {
  const query = new URLSearchParams();
  if (params?.from) query.set('from', String(params.from));
  if (params?.to) query.set('to', String(params.to));
  return `/api/reports/receipts.csv${query.toString() ? `?${query.toString()}` : ''}`;
}

export function buildSalesSummaryPdfFilename(params?: { from?: number; to?: number }) {
  const from = formatDatePart(params?.from);
  const to = formatDatePart(params?.to);
  return `sales-summary-${from}-${to}.pdf`;
}

export function buildSalesSummaryPdfUrl(params?: { from?: number; to?: number; storeId?: string; storeName?: string }) {
  const query = new URLSearchParams();
  if (params?.from) query.set('from', String(params.from));
  if (params?.to) query.set('to', String(params.to));
  if (params?.storeId) query.set('storeId', params.storeId);
  if (params?.storeName) query.set('storeName', params.storeName);
  return `/api/reports/sales-summary.pdf${query.toString() ? `?${query.toString()}` : ''}`;
}

export async function downloadReceiptsCsv(pin: string, params?: { from?: number; to?: number }) {
  const response = await fetch(buildReceiptsCsvUrl(params), {
    headers: { 'x-user-pin': pin }
  });

  if (!response.ok) {
    const text = await response.text();
    try {
      const json = JSON.parse(text);
      throw new Error(json.message || 'Export failed');
    } catch {
      throw new Error(text || `HTTP Error ${response.status}`);
    }
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = buildReceiptsCsvFilename(params);
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
}

export async function downloadSalesSummaryPdf(
  pin: string,
  params?: { from?: number; to?: number; storeId?: string; storeName?: string }
) {
  const response = await fetch(buildSalesSummaryPdfUrl(params), {
    headers: { 'x-user-pin': pin }
  });

  if (!response.ok) {
    const text = await response.text();
    try {
      const json = JSON.parse(text);
      throw new Error(json.message || 'Export failed');
    } catch {
      throw new Error(text || `HTTP Error ${response.status}`);
    }
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = buildSalesSummaryPdfFilename(params);
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
}
