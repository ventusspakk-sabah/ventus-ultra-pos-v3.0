# 模組矩陣

## 10 大模組
1. Sales：收銀、Receipt、Refund、付款方式、折扣、列印/分享
2. Rooms：房態、派房、派工、履約狀態
3. Customers：會員、錢包、推薦、歷史
4. Employees：員工、角色、PIN、權限
5. Inventory：商品主檔、庫存、庫存流水、調整
6. Reports：銷售摘要、CSV 導出、查詢篩選
7. Shift：開班、關班、現金動作、差異
8. Payments：支付可插拔（stub / sandbox / 正式）
9. Hardware：列印可插拔（browser/cloud/lan）
10. Audit：審計日誌、敏感操作留痕

## 最終交付範圍
- Sales：封閉
- Shift：封閉
- Rooms：封閉
- Customers：封閉
- Inventory：封閉
- Reports：封閉
- Audit：封閉
- Android Delivery：封閉

## 角色可見模組
- Owner：全部模組
- Admin：全部模組
- Manager：POS、ROOM、RESIT、DASHBOARD/REPORTS、CASH、CUSTOMER、MENU、APPT、STAFF、COMMISSION、ACCOUNTING、APPROVAL、NOTIFICATIONS、INVENTORY
- Cashier：POS、ROOM、RESIT、CASH
- Therapist：ROOM、APPT、RESIT、COMMISSION

## 角色敏感操作
- Owner / Admin：全部敏感操作
- Manager：`shift.open`、`shift.close`、`sales.refund`、`reports.view`、`inventory.adjust`
- Cashier：`shift.open`
- Therapist：無管理性敏感操作

## 交付口徑
- `DASHBOARD` 與 `REPORTS` 視為同一個商業報表模組
- `RESIT` 是現有 view id，交付口徑等同 Receipt / Orders
- Android 屬於交付形態，不是獨立業務模組

## 版本原則
- 基礎版：Sales + Shift + Audit
- 進階版：+ Rooms + Customers + Employees
- 專業版：+ Inventory + Reports + Payments + Hardware
