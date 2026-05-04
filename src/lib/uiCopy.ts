const EMPTY_STATE_COPY = {
  no_recent_movements: '目前沒有最近異動。',
  no_waiting_orders: '目前沒有候位中的訂單。',
  no_available_rooms: '目前無可用房間。',
  no_pending_appointments: '目前沒有待處理預約。',
  no_available_staff: '目前沒有可用技師。',
  no_money_flows: '目前沒有收付追蹤記錄。'
} as const;

type EmptyStateCopyKey = keyof typeof EMPTY_STATE_COPY;

export function getEmptyStateCopy(key: EmptyStateCopyKey) {
  return EMPTY_STATE_COPY[key];
}

export function getActionErrorCopy(
  code: 'NEGATIVE_STOCK' | 'LOSS_NOTE_REQUIRED' | 'THERAPIST_CONFLICT'
) {
  if (code === 'NEGATIVE_STOCK') return '庫存不足，不能扣成負數。';
  if (code === 'LOSS_NOTE_REQUIRED') return '損耗必須填寫原因。';
  return '指定技師在此時段已有安排，請先改派其他技師。';
}

export function getVerificationStatusCopy(
  status: 'PENDING' | 'MATCHED' | 'MISMATCH' | 'NEEDS_REVIEW'
) {
  if (status === 'MATCHED') return '校驗通過';
  if (status === 'MISMATCH') return '校驗異常';
  if (status === 'NEEDS_REVIEW') return '待人工複核';
  return '待校驗';
}
