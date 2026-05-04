import { apiFetch } from '../lib/api';

export async function fetchCurrentShift(pin: string) {
  return apiFetch<any>('/api/shifts/current', {
    headers: { 'x-user-pin': pin }
  });
}

export async function openShiftApi(pin: string, openedBy: string, openedCash: number) {
  return apiFetch<any>('/api/shifts/open', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-pin': pin },
    body: JSON.stringify({ openedBy, openedCash })
  });
}

export async function closeShiftApi(pin: string, shiftId: string, actualCash: number, expectedCash: number) {
  return apiFetch<any>('/api/shifts/close', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-pin': pin },
    body: JSON.stringify({ shiftId, actualCash, expectedCash })
  });
}

