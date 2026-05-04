import { apiFetch } from '../lib/api';

export async function fetchCurrentSubscription(pin: string) {
  return apiFetch<any>('/api/subscription/current', {
    headers: { 'x-user-pin': pin }
  });
}

export async function activateSubscription(pin: string, payload: { plan_code: 'FREE' | 'PRO' | 'ANNUAL'; billing_cycle: 'monthly' | 'yearly'; tax_addon_enabled?: number }) {
  return apiFetch<any>('/api/subscription/activate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-pin': pin },
    body: JSON.stringify(payload)
  });
}

export async function startTrialSubscriptionApi(
  pin: string,
  payload: { billing_source: 'google_play' | 'card_gateway'; card_binding_ref: string; tax_addon_enabled?: number }
) {
  return apiFetch<any>('/api/subscription/start-trial', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-pin': pin },
    body: JSON.stringify(payload)
  });
}
