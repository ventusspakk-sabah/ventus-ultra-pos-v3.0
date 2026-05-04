import { apiFetch } from '../lib/api';

export async function requestPrintReceipt(receiptId: string, mode: 'browser' | 'cloud' | 'lan', pin: string, target?: string) {
  return apiFetch<any>('/api/hardware/print/receipt', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-pin': pin
    },
    body: JSON.stringify({
      receiptId,
      mode,
      target
    })
  });
}

