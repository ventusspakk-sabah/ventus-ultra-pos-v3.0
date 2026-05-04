import { apiFetch } from '../lib/api';

export async function loginWithPinApi(pin: string) {
  return apiFetch<any>('/api/auth/pin-login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin })
  });
}

