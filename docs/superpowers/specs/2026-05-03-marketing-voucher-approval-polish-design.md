# Marketing Voucher Approval Polish Design

## 1. 背景

第二階段第 3 組聚焦：

- `MarketingView`
- `VoucherApprovalView`

目前兩者已具備基礎可用能力，但仍偏向簡單列表：

- 行銷券缺少經營摘要
- 券狀態與使用表現不夠直觀
- 審批區只有待審列表，缺少摘要與風險感
- 空狀態與操作文案還不夠像正式門店後台

## 2. 目標

- 強化行銷券摘要與活動感
- 強化券的狀態與使用可讀性
- 強化審批區的待審、已核准、風險感知
- 保持現有券與 voucher 邏輯不被破壞

## 3. 非目標

- 不做完整 CRM 行銷自動化
- 不做複雜券規則引擎
- 不做多級審批系統

## 4. 範圍

1. `MarketingView`
2. `VoucherApprovalView`

## 5. Marketing 打磨方向

- 增加活動摘要卡
- 清楚區分百分比券與固定金額券
- 顯示最低消費、使用次數、狀態
- 空狀態更清楚

## 6. Approval 打磨方向

- 增加待審摘要
- 更清楚顯示申請人、金額、建立時間
- 更清楚區分待審 / 已批 / 已拒
- PIN 審核動作保留

## 7. 技術原則

- 優先在 UI 層增強
- 不重寫 voucher 主流程
- 保持現有 approveWithdrawal 邏輯

## 8. 驗證策略

- 行銷頁更清楚顯示券資料與摘要
- 審批頁更清楚顯示待審數與風險
- `npm run lint`
- `npm run build`

## 9. 完成定義

- Marketing 更像活動工作台
- Approval 更像審批中心
