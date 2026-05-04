import { apiFetch } from '../lib/api';

export async function createWithdrawalApi(pin: string, payload: any) {
  return apiFetch<any>('/api/withdrawals', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-pin': pin },
    body: JSON.stringify(payload)
  });
}

export async function listWithdrawalsApi(pin: string) {
  return apiFetch<any>('/api/withdrawals', {
    headers: { 'x-user-pin': pin }
  });
}

