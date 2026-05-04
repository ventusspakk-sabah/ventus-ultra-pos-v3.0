import { apiFetch } from '../lib/api';

export async function fetchMerchantProfileApi(pin: string) {
  return apiFetch<any>('/api/merchant/profile', {
    headers: { 'x-user-pin': pin }
  });
}

export async function fetchMerchantEmployeesApi(pin: string) {
  return apiFetch<any>('/api/merchant/employees', {
    headers: { 'x-user-pin': pin }
  });
}

export async function saveMerchantEmployeeApi(
  pin: string,
  payload: { id?: string; storeId?: string; name: string; role: string; pin?: string | null; canLogin?: boolean }
) {
  return apiFetch<any>('/api/merchant/employees', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-pin': pin },
    body: JSON.stringify(payload)
  });
}

export async function createMerchantStoreApi(
  pin: string,
  payload: { name: string; code?: string; isMain?: boolean }
) {
  return apiFetch<any>('/api/merchant/stores', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-pin': pin },
    body: JSON.stringify(payload)
  });
}
