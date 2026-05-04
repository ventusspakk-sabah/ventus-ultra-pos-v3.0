import { apiFetch } from '../lib/api';

export async function fetchCustomers(pin: string, q?: string, isAgent?: boolean) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (typeof isAgent === 'boolean') params.set('isAgent', String(isAgent));
  return apiFetch<any>(`/api/customers${params.toString() ? `?${params.toString()}` : ''}`, {
    headers: { 'x-user-pin': pin }
  });
}

export async function saveCustomer(pin: string, payload: any) {
  return apiFetch<any>('/api/customers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-pin': pin },
    body: JSON.stringify(payload)
  });
}

export async function adjustCustomerWalletApi(pin: string, customerId: string, delta: number, type: string, note?: string) {
  return apiFetch<any>(`/api/customers/${customerId}/wallet-adjust`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-pin': pin },
    body: JSON.stringify({ delta, type, note })
  });
}

