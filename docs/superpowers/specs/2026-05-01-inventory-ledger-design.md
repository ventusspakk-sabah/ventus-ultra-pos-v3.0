# 門店級庫存流水設計

## 目標

把目前以 `auditLogs` 為主的庫存調整記錄，升級成真正可追蹤的門店級庫存流水，讓每次庫存變化都能被獨立記錄、查詢與顯示，並作為後續進銷存能力的基礎。

這一輪只做前端本地資料模型與 UI，維持現有單機 / localStorage 風格，不額外引入後端新表。

## 範圍

這一輪會包含：

- 新增獨立的庫存流水資料模型
- 流水類型：`IN`、`OUT`、`ADJUST`、`LOSS`
- 每筆流水綁定 `store_id`
- `InventoryView` 顯示最近流水
- 新增 / 編輯庫存時，同步寫入流水
- 保留現有 `auditLogs`，但把它降級為審計輔助，不再作為主要庫存追蹤來源

這一輪不包含：

- 採購單
- 供應商
- 自動成本核算
- 後端同步 API
- 多倉概念

## 設計選項

### 方案 A：正式庫存流水

做獨立 `inventoryMovements`，每次庫存變更都記成一筆 movement。

優點：

- 結構清楚，可延伸進銷存
- 可做門店篩選、類型篩選、時間線
- 與 `auditLogs` 責任清楚分離

缺點：

- 需要補 migration 與新 UI

### 方案 B：延續 audit log

所有庫存變更繼續寫在 `auditLogs`，只補 UI。

優點：

- 變更最少

缺點：

- 審計與業務資料混雜
- 不利於後續入庫 / 出庫 / 損耗擴充

### 方案 C：混合過渡

同時保留 audit log 與簡化流水，逐步切換。

優點：

- 過渡平滑

缺點：

- 兩套資料來源易混淆

### 採用方案

採用方案 A。

原因：這條線最符合你目前正在推進的多門店 SaaS POS 結構，也能直接承接後續的入庫、出庫、損耗與採購雛形。

## 資料模型

新增 `inventoryMovements` 陣列，單筆欄位如下：

- `id`
- `item_id`
- `item_name`
- `store_id`
- `store_name`
- `type`: `IN` | `OUT` | `ADJUST` | `LOSS`
- `before`
- `after`
- `delta`
- `note`
- `createdAt`
- `createdByUserId`
- `createdByUserName`

## 事件規則

### 新增商品

- 若初始庫存大於 0，建立一筆 `IN`
- `before = 0`
- `after = 初始庫存`
- `delta = 初始庫存`

### 編輯商品

- 若庫存增加，建立一筆 `IN`
- 若庫存減少，建立一筆 `OUT`
- 若只是修正數字且原因屬於人工更正，建立一筆 `ADJUST`
- 若原因明確是報損 / 遺失，建立一筆 `LOSS`

### 備註規則

- 使用者可在表單輸入備註
- 若選了 `LOSS`，備註不得為空

## UI 變更

### InventoryView

頁面分成兩塊：

1. 庫存列表
2. 最近流水

最近流水顯示：

- 商品名稱
- 類型
- `before -> after`
- `delta`
- 備註
- 門店
- 時間

### 編輯視窗

在現有表單中新增：

- `調整類型`
- `調整原因 / 備註`

若是新增商品，可預設類型為 `IN`。
若是編輯商品，預設依庫存差值自動帶出：

- 增加：`IN`
- 減少：`OUT`
- 無法判斷時：`ADJUST`

## 門店規則

- 每筆流水必須有 `store_id`
- 只顯示當前 `currentStore` 的流水
- 舊資料不會反推生成歷史流水
- 從本次功能上線後開始累積正式流水

## 相容策略

- 保留 `auditLogs`
- 保存庫存時仍可同步寫一筆 `INVENTORY_ADJUST` 到 audit log
- 庫存頁主要顯示 `inventoryMovements`
- `auditLogs` 保留給安全稽核與通用操作追蹤

## 測試範圍

至少包含：

- 新增商品建立 `IN` 流水
- 編輯商品庫存下降建立 `OUT` 流水
- `LOSS` 類型要求備註
- 只顯示當前門店流水
- 舊資料 migration 不破壞現有庫存與門店隔離

## 風險與控制

### 風險 1：流水與 audit log 雙寫造成混淆

控制方式：

- Inventory 頁只把流水當主來源
- `auditLogs` 不再作為庫存列表依據

### 風險 2：舊資料沒有歷史流水

控制方式：

- 明確接受歷史資料只保留現況，不補歷史倒推
- 從功能上線後開始累積正式流水

### 風險 3：類型判斷不一致

控制方式：

- UI 預設值可自動推斷
- 使用者仍可手動選擇最終類型

## 實作步驟概覽

1. 新增 `inventoryMovement` 型別與 helper
2. 在 `PosContext` 增加 `inventoryMovements` state 與 localStorage
3. 在 `InventoryView` 保存流程建立 movement
4. 以 movement 取代目前最近調整列表資料來源
5. 保留 audit log 雙寫
6. 補測試、lint、build
