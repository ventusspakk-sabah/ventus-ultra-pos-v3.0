# UAT 驗收清單

## Sales
- 可下單、結賬、生成 receipt
- 可掛單並重新取回
- 派房後可完成服務再進入結賬
- Receipt 清單需正確區分待派房、服務中、待收款、已收款、已退款
- receipt 可查、可列印、可 Email/WhatsApp 分享
- 可退款，且退款後 receipt/refund/報表一致

## Shift
- 可開班
- 班次中現金銷售累計正確
- 關班前若仍有 `pending_room`、`in_progress`、`completed` 未收款單，系統阻止
- 現金不對平時，系統阻止並提示差異
- 關班成功後產生 shift voucher 與 audit log

## Rooms
- 可派房、派工、完成服務
- 房間僅在 `VACANT` 狀態可派單
- `OCCUPIED` / `CLEANING` 房不可誤派
- 清潔完成後可回復 `VACANT`
- 使用中或仍綁定訂單的房間不可刪除
- Therapist workspace 僅顯示自己的服務單

## Inventory
- 零售品售出扣庫
- 退款回庫
- 人工調整留痕
- 採購收貨後庫存正確回寫
- 盤點差異能生成調整記錄

## Customers / Approval
- 可新增會員並回到 POS 選用
- Wallet 支付與退款後餘額一致
- Agent 提現建立、審核、批准結果一致
- 非授權角色不能執行退款或管理性操作

## Reports
- 銷售摘要與 CSV 導出一致
- Reports / Dashboard 入口與權限一致
- 只計入已收款營收
- 分店切換後摘要不串店

## Payments / Hardware
- stub 支付流程可跑通
- cloud/lan/browser 列印接口可呼叫

## Android Delivery
- 前端修改後可依 `build -> sync -> open/build` 流程更新 Android shell
- debug APK 可由 GitHub Actions 下載並安裝
- 文件需明確區分 debug APK、release APK、release AAB
- release signing 要求已在文件中定義
