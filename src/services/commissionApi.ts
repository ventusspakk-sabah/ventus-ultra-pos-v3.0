import { apiFetch } from '../lib/api';

export async function fetchCommissionSummary(pin: string) {
  return apiFetch<any>('/api/commissions-summary', {
    headers: { 'x-user-pin': pin }
  });
}

