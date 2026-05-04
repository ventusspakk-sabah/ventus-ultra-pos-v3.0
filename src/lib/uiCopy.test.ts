import { describe, expect, it } from 'vitest';
import { getActionErrorCopy, getEmptyStateCopy, getVerificationStatusCopy } from './uiCopy';

describe('uiCopy', () => {
  it('returns consistent empty-state copy keys', () => {
    expect(getEmptyStateCopy('no_recent_movements')).toBe('目前沒有最近異動。');
    expect(getEmptyStateCopy('no_waiting_orders')).toBe('目前沒有候位中的訂單。');
    expect(getEmptyStateCopy('no_available_rooms')).toBe('目前無可用房間。');
  });

  it('keeps empty-state copy available for pending appointments and staff shortages', () => {
    expect(getEmptyStateCopy('no_pending_appointments')).toBe('目前沒有待處理預約。');
    expect(getEmptyStateCopy('no_available_staff')).toBe('目前沒有可用技師。');
  });

  it('returns consistent action error copy', () => {
    expect(getActionErrorCopy('NEGATIVE_STOCK')).toBe('庫存不足，不能扣成負數。');
    expect(getActionErrorCopy('LOSS_NOTE_REQUIRED')).toBe('損耗必須填寫原因。');
    expect(getActionErrorCopy('THERAPIST_CONFLICT')).toBe('指定技師在此時段已有安排，請先改派其他技師。');
  });

  it('keeps known empty-state keys stable for room and inventory flows', () => {
    expect(getEmptyStateCopy('no_recent_movements')).toContain('最近異動');
    expect(getEmptyStateCopy('no_available_rooms')).toContain('可用房間');
  });

  it('exposes stable copy for no available staff state', () => {
    expect(getEmptyStateCopy('no_available_staff')).toBe('目前沒有可用技師。');
  });

  it('returns stable copy for money flow empty state and verification statuses', () => {
    expect(getEmptyStateCopy('no_money_flows')).toBe('目前沒有收付追蹤記錄。');
    expect(getVerificationStatusCopy('MATCHED')).toBe('校驗通過');
    expect(getVerificationStatusCopy('NEEDS_REVIEW')).toBe('待人工複核');
  });
});
