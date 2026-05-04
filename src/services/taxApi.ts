import { apiFetch } from '../lib/api';

export async function fetchTaxSummary(pin: string, params?: { from?: number; to?: number; storeId?: string }) {
  const query = new URLSearchParams();
  if (params?.from) query.set('from', String(params.from));
  if (params?.to) query.set('to', String(params.to));
  if (params?.storeId) query.set('storeId', params.storeId);
  return apiFetch<any>(`/api/tax/summary${query.toString() ? `?${query.toString()}` : ''}`, {
    headers: { 'x-user-pin': pin }
  });
}

export async function fetchEinvoicePreview(pin: string, params?: { from?: number; to?: number; storeId?: string }) {
  const query = new URLSearchParams();
  if (params?.from) query.set('from', String(params.from));
  if (params?.to) query.set('to', String(params.to));
  if (params?.storeId) query.set('storeId', params.storeId);
  return apiFetch<any>(`/api/tax/einvoice-preview${query.toString() ? `?${query.toString()}` : ''}`, {
    headers: { 'x-user-pin': pin }
  });
}

