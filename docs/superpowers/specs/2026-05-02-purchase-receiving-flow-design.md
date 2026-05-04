# 採購入庫完整版設計

## 目標

在現有：

- 商品庫存
- 入庫 / 出庫 / 損耗
- inventory movements
- 盤點流程

基礎上，補上真正可用的採購入庫主流程，讓門店或店經理可以完成：

- 管理供應商
- 建立採購單
- 追蹤採購單狀態
- 執行收貨入庫
- 處理收貨差異
- 支援部分到貨
- 留下最近採購與收貨紀錄

這一輪的目標不是做完整 ERP，而是把目前的庫存模組往上游補成一條可操作的進貨閉環。

## 產品定位

採用 **門店採購閉環** 定位，而不是：

- 成本核算系統
- 財務對帳系統
- 總部審批系統
- 多倉採購分發系統

也就是說，這一輪關注的是：

- 店內缺貨時可以建立採購單
- 貨到了可以收貨
- 實收與預期不一致時可以記錄差異
- 入庫後會同步更新當前庫存與流水

而不是先做：

- 採購價格分析
- 供應商帳期
- 付款管理
- 發票管理
- 跨倉調撥

## 設計選項

### 方案 A：單輪閉環

同一輪完成：

- 供應商
- 採購單
- 收貨
- 收貨差異
- 部分到貨
- 入庫流水
- 最近紀錄

優點：

- 與現有庫存流程最完整接上
- 使用者能直接跑完一條真實採購路徑
- 下一輪接補貨預警最自然

缺點：

- 需要新增一層採購資料結構
- UI 複雜度高於單純入庫操作

### 方案 B：雙階段

先做供應商與採購單，下一輪再做收貨與差異。

優點：

- 每輪風險較低
- 可以更細緻拆分驗證

缺點：

- 這一輪無法形成真正閉環
- 對現場可用性提升有限

### 方案 C：資料先行

先把 helper、資料模型與規則做完整，UI 只提供精簡入口。

優點：

- 技術基礎最穩

缺點：

- 使用者體感完成度低
- 與前幾輪「helper + UI + 驗證」節奏不一致

### 採用方案

採用方案 A：單輪閉環。

原因：目前系統已經有庫存操作流與盤點能力，最值得補的是「貨怎麼進來」這條上游主鏈。若這一輪只做資料或只做半套流程，會讓進銷存深化停在中段，商用價值不夠完整。

## 第一輪範圍

包含：

- 供應商資料建立與基本列表
- 採購單建立
- 採購單明細
- 採購單狀態流轉
- 收貨入庫
- 部分到貨
- 收貨差異標示
- 最近採購 / 收貨紀錄
- 當前分店範圍
- 收貨後同步更新庫存與流水

不包含：

- 採購審批
- 成本價 / 毛利分析
- 付款狀態
- 發票管理
- 供應商績效分析
- 多倉 / 總倉
- 退貨給供應商
- 自動補貨演算法

## 核心資料概念

第一輪新增輕量採購資料概念，延續目前 `InventoryView` + local state / localStorage 模式：

- `suppliers`
- `purchaseOrders`
- `purchaseOrderItems`
- `purchaseReceipts`

### 1. suppliers

至少包含：

- `id`
- `name`
- `contactName`
- `phone`
- `note`
- `storeId`
- `createdAt`

第一輪不做複雜供應商主檔，只要足夠支撐採購單選擇與最近紀錄即可。

### 2. purchaseOrders

至少包含：

- `id`
- `orderNumber`
- `storeId`
- `storeName`
- `supplierId`
- `supplierName`
- `status`
- `createdAt`
- `createdByUserId`
- `createdByUserName`
- `note`
- `items`

### 3. purchaseOrderItems

每筆明細至少包含：

- `inventoryId`
- `itemName`
- `sku`
- `orderedQuantity`
- `receivedQuantity`
- `pendingQuantity`

### 4. purchaseReceipts

每次收貨至少保留：

- `id`
- `purchaseOrderId`
- `storeId`
- `storeName`
- `supplierId`
- `supplierName`
- `receivedAt`
- `receivedByUserId`
- `receivedByUserName`
- `lines`
- `note`

其中 `lines` 至少包含：

- `inventoryId`
- `itemName`
- `orderedQuantity`
- `previousReceivedQuantity`
- `receivedThisTime`
- `newReceivedQuantity`
- `differenceToOrder`

## 狀態模型

採購單第一輪狀態收斂為：

- `OPEN`
- `PARTIAL`
- `RECEIVED`

### 狀態定義

- `OPEN`
  - 已建立採購單
  - 尚未收任何貨

- `PARTIAL`
  - 已收部分貨
  - 仍有未到數量

- `RECEIVED`
  - 採購單全部到貨完成

第一輪不做：

- `CANCELLED`
- `APPROVING`
- `REJECTED`

避免過早引入審批與反向流程。

## UI 板塊

### 1. 供應商區塊

在 `INVENTORY` 內新增採購入庫區塊，先提供輕量供應商入口。

至少包含：

- 新增供應商
- 供應商列表
- 可在建立採購單時選擇供應商

第一輪不需要獨立供應商管理頁。

### 2. 採購單建立

使用者可在當前分店建立採購單。

欄位至少包含：

- 供應商
- 採購單名稱或單號顯示
- 採購備註
- 採購商品明細

每筆商品明細至少包含：

- 商品
- 採購數量

建立時規則：

- 明細至少一筆
- 每筆採購數量必須大於 `0`
- 只能選擇當前分店商品

### 3. 採購單列表

至少顯示當前店最近採購單：

- 單號
- 供應商
- 狀態
- 建立時間
- 明細數
- 已收 / 未收摘要

第一輪只需要最近列表，不做完整搜尋中心。

### 4. 收貨入庫

對 `OPEN` 或 `PARTIAL` 狀態的採購單，可進行收貨。

收貨畫面至少顯示：

- 商品名稱
- 採購數量
- 已收數量
- 本次收貨數量
- 剩餘待收

提交後行為：

- 更新採購單各明細的 `receivedQuantity`
- 更新 `pendingQuantity`
- 更新採購單狀態
- 對實際收貨商品寫入 inventory movements
- 更新現有庫存
- 留下 receipt 記錄

### 5. 收貨差異

第一輪收貨差異採 **單次實收不超過待收** 的保守策略：

- 若本次收貨數量小於待收數量
  - 視為部分到貨
  - 允許提交

- 若本次收貨數量等於待收數量
  - 視為本項到齊

- 若本次收貨數量大於待收數量
  - 阻止提交並提示錯誤

也就是說，第一輪的「差異」主要是：

- 少到
- 分批到貨

不支援：

- 超收到貨
- 替代品入庫
- 收貨時臨時改品項

### 6. 最近收貨紀錄

至少顯示最近幾筆收貨：

- 採購單號
- 供應商
- 收貨時間
- 收貨人
- 本次收貨品項數
- 本次收貨總數量

## 資料規則

### 規則 1：採購單建立

建立採購單時：

- 所有商品必須屬於當前分店
- 同一商品可在第一輪限制為一張單內只出現一次
- `orderedQuantity > 0`
- 初始 `receivedQuantity = 0`
- 初始 `pendingQuantity = orderedQuantity`
- 初始 `status = OPEN`

### 規則 2：收貨數量

每次收貨：

- `receivedThisTime >= 0`
- 至少一筆 `receivedThisTime > 0`
- `newReceivedQuantity = previousReceivedQuantity + receivedThisTime`
- `newReceivedQuantity <= orderedQuantity`

### 規則 3：部分到貨

若任一明細仍有：

- `pendingQuantity > 0`

則採購單狀態為：

- `PARTIAL`

若所有明細都已到齊：

- `pendingQuantity = 0`

則採購單狀態為：

- `RECEIVED`

### 規則 4：入庫寫帳

每個本次實收數量大於 `0` 的商品，都要建立正式 inventory movement。

第一輪建議新增明確類型：

- `PURCHASE_IN`

原因：這能和一般手動 `IN` 區分，後續做採購分析或補貨追蹤會更清楚。

若本輪為了相容而先沿用 `IN`，也必須在 `note` 中帶出採購單號；但首選仍是新增 `PURCHASE_IN` 類型。

### 規則 5：庫存更新

收貨成功後：

- `after = before + receivedThisTime`
- `delta = +receivedThisTime`
- 只更新本次實際收貨的商品

### 規則 6：收貨紀錄

每次收貨都必須留下 receipt 記錄，即使它只是同一張採購單的其中一次部分到貨。

## 權限規則

沿用現有可調整庫存角色，但分成兩層操作：

- 可調整庫存角色
  - 可新增供應商
  - 可建立採購單
  - 可執行收貨入庫

- 不可調整庫存角色
  - 可看清單
  - 不可提交採購與收貨操作

第一輪不額外拆：

- 建單權限
- 收貨權限
- 審批權限

## 相容策略

- 不破壞既有 `IN / OUT / LOSS / STOCKTAKE_ADJUST`
- 採購入庫作為 `INVENTORY` 內新增流程
- 採購資料先比照盤點採本地 state / localStorage 模式
- 舊資料不需 migration

若新增 movement type：

- `inventoryMovement.ts`
  - 需擴充 `InventoryMovementType`

這是局部相容調整，不影響既有資料讀取。

## 錯誤與邊界

### 邊界 1：沒有供應商

若使用者尚未建立供應商：

- 不可直接完整建立採購單
- 需先新增供應商，或在流程內提供快速新增

### 邊界 2：採購單沒有明細

- 不可提交

### 邊界 3：數量不合法

以下都不可提交：

- 採購數量 `<= 0`
- 收貨數量 `< 0`
- 所有收貨列都為 `0`

### 邊界 4：超過待收數量

若本次收貨讓：

- `newReceivedQuantity > orderedQuantity`

則阻止提交。

### 邊界 5：非當前分店商品

不得被加入採購單或收貨流程。

### 邊界 6：已收完的採購單

`RECEIVED` 狀態不可再次收貨。

## 測試範圍

至少包含：

- 建立供應商成功
- 建立採購單成功
- 採購單初始狀態為 `OPEN`
- 收貨後正確更新庫存
- 收貨後正確寫入 `PURCHASE_IN` movement
- 部分到貨後狀態轉為 `PARTIAL`
- 全部到齊後狀態轉為 `RECEIVED`
- 不可超收
- 不可建立空採購單
- 不可操作非當前分店商品

## 建議實作切分

1. 新增 `purchaseReceiving` helper 與測試
2. 補供應商 / 採購單 / 收貨資料結構與 localStorage 持久化
3. 在 `InventoryView` 接入供應商與採購單入口
4. 接入收貨 UI、部分到貨與狀態流轉
5. 擴充 inventory movement 類型與寫帳
6. 補定向測試、全量測試、lint、build

## 預期交付結果

完成後，`INVENTORY` 會從目前的：

- 手動入庫 / 出庫 / 損耗
- 正式盤點

升級成：

- 可建立供應商
- 可建立採購單
- 可做收貨入庫
- 可處理部分到貨
- 可保留採購與收貨紀錄

也就是把目前庫存模組補成一條更完整、可日常使用的門店進貨閉環。
