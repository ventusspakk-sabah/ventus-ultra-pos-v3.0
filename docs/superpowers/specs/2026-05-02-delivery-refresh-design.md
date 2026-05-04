# Delivery Refresh Design

## 1. 背景

目前專案已在本輪會話中完成以下新能力：

- 庫存盤點流程
- 採購入庫流程
- 補貨預警與補貨採購草稿
- Android 適配基線
  - Capacitor Android shell
  - 本地 manifest icons
  - service worker 註冊
  - Android Studio 同步流程文件

但既有交付文件 `delivery-summary.md` 與 `delivery-message-client.md` 仍停留在較早版本，尚未反映上述能力與最新驗證結果，因此需要做一次最小範圍的交付刷新。

## 2. 目標

本次交付刷新只做文件更新，不新增功能、不調整既有業務流程。

具體目標：

- 更新 `delivery-summary.md`，使其成為當前版本的正式交付總覽
- 更新 `delivery-message-client.md`，讓對客說法與目前版本能力一致
- 補入本輪新增模組與 Android 交付能力
- 補入最新驗證結果，作為當前交付依據
- 保留對已知但不阻塞交付事項的說明

## 3. 範圍

### 3.1 會更新的文件

- `delivery-summary.md`
- `delivery-message-client.md`

### 3.2 不在本次範圍

- 不新增 `delivery-checklist.md`
- 不重打新的 release zip
- 不修改任何業務功能或 UI
- 不新增測試，只引用本輪已完成的驗證結果

## 4. 內容設計

### 4.1 `delivery-summary.md`

刷新後應包含：

- 最新交付狀態
  - 當前版本可作為正式交付候選版
  - 本輪新增能力摘要
- 最新驗證結果
  - `npm test`
  - `npm run lint`
  - `npm run build`
  - `npm run android:sync`
- 功能地圖更新
  - 盤點流程
  - 採購入庫
  - 補貨預警
  - Android / PWA 基線
- 驗收清單補強
  - 對應 helper / tests / docs 的依據
- 交付說法更新
  - 對外說法
  - 對內交接說法
- 剩餘可選優化
  - 前端拆包優化
  - Android 原生能力深化
  - 第三方正式接入

### 4.2 `delivery-message-client.md`

刷新後應包含：

- 短訊息版
  - 可直接發送給客戶 / 老闆
  - 說明核心功能已完成並可交付
- 正式交付說明版
  - 補入盤點、採購入庫、補貨預警、Android 適配
  - 明確說明最新驗證已完成
- 即時通訊發送版
  - 用更口語但專業的方式表達目前已可交付

## 5. 驗證策略

本次為文件刷新，不新增功能驗證。

文件內引用的驗證結果以本輪已完成的最新結果為準：

- `npm test` 通過
- `npm run lint` 通過
- `npm run build` 通過
- `npm run android:sync` 通過

並在說明中保留以下非阻塞事項：

- Vite production build 仍有 chunk size warning
- 此項屬於後續效能優化，不阻塞當前交付

## 6. 風險與控制

- 風險：若交付文件寫法與現有程式能力不一致，會造成對外溝通誤差
- 控制方式：只引用本輪已完成的功能與已驗證過的事實，不擴寫未落地能力

- 風險：Android 能力被誤解為已完成完整原生功能
- 控制方式：描述為 Android 適配基線與 Android Studio 打包 / 同步能力，不誇大為完整原生 App 客製能力

## 7. 完成定義

以下條件全部成立，即視為本次交付刷新完成：

- `delivery-summary.md` 已更新為最新版本
- `delivery-message-client.md` 已更新為最新版本
- 內容已覆蓋盤點、採購入庫、補貨預警、Android 適配
- 文件中的驗證結果與本輪實際結果一致
- 文件語氣可直接用於對內交接與對外發送
