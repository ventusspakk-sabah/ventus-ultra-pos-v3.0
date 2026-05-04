# 狀態機

## 訂單
- `pending_room` → `in_progress` → `completed` → `paid`
- `paid` → `refunded`
- `pending_room|in_progress|completed` → `voided`

## 房間
- `VACANT` → `OCCUPIED` → `CLEANING` → `VACANT`

## 提現
- `pending` → `approved`
- `pending` → `rejected`

## 支付
- `pending` → `paid`
- `pending` → `failed`
- `paid` → `refunded`

