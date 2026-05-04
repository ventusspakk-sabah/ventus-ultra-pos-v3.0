# Android 適配設計

## 目標

在現有：

- `Vite + React` 前端
- 已有 `manifest.json`
- 可正常 `build`
- 使用者會用 `Android Studio`

基礎上，把專案補成：

- 可被 Android 容器包裝
- 可在 Android Studio 開啟
- 可維持 Web 版本正常運作
- 具備基本 PWA 安裝能力

這一輪的目標不是把系統改寫成原生 App，而是讓現有前端具備：

- Android shell 可跑
- PWA 可裝
- 後續原生整合有清楚落點

## 產品定位

採用 **Capacitor 為主、PWA 為底** 的雙軌策略。

也就是：

- Android 端主包裝方式：`Capacitor`
- Web 端安裝能力底座：`PWA`

這樣可以同時滿足：

- 你使用 Android Studio 的工作流
- 現有 Web 專案的持續可交付性

## 為什麼不是其他方向

### 不是純 PWA

只做 PWA 的問題：

- 不會直接產生 Android Studio 可開的工程
- 後續若要進一步接原生能力，仍要補壳層

### 不是直接重做 React Native / Flutter

這會：

- 完全偏離目前專案結構
- 重寫 UI 與流程成本過高
- 讓目前已完成的大量模組失去累積價值

### 不是重型原生整合

這一輪先不碰：

- 原生藍牙
- 原生列印 SDK
- 原生推播
- 原生相機重構

因為這會把「可包、可跑、可交付」的適配輪次，拉成大型平台重構。

## 設計選項

### 方案 A：Capacitor 殼層

聚焦：

- 建立 Android WebView 容器
- 打通 `build -> sync -> Android Studio`

優點：

- 最符合 Android Studio 使用情境
- 後續原生擴充路徑清楚

缺點：

- 如果沒有 PWA 底層，Web 安裝體驗仍弱

### 方案 B：PWA 優先

聚焦：

- 補齊 installability
- 補 service worker
- 強化 Web 端安裝體驗

優點：

- 對 Web 版本也有幫助
- 成本較低

缺點：

- 仍不等於 Android Studio 工程

### 方案 C：雙軌一起

聚焦：

- Capacitor Android shell
- PWA installability
- 路徑與資產相容性

優點：

- Android 與 Web 都能兼顧
- 交付說法最完整
- 後續交付刷新最順

缺點：

- 比單軌重一些

### 採用方案

採用方案 C：雙軌一起，但以 `Capacitor` 為主、`PWA` 為底。

原因：這最符合目前專案與你的工具鏈，也能避免做完 Android 後又回頭補 Web 安裝能力。

## 第一輪範圍

包含：

- 新增 Capacitor 基本依賴與配置
- 建立 Android 工程外殼
- 對齊 web build 輸出給 Android 容器使用
- 檢查路由 / 資源路徑 / reload 行為是否適合 WebView
- 補 PWA 最小可安裝條件
- 補 service worker 的基本策略
- 補 Android 啟動 / 同步 / build 文件

不包含：

- 上架 Play Store
- 原生支付 SDK
- 原生藍牙 / USB / 條碼槍驅動
- 原生列印 SDK 整合
- 推播通知
- 完整離線同步引擎
- 大型 mobile-first UI 重構

## 現況判讀

目前已知條件：

- 專案為 `Vite + React`
- `public/manifest.json` 已存在
- 尚未看到：
  - `capacitor.config.*`
  - `android/` 工程
  - 明確的 service worker 註冊
  - `vite-plugin-pwa`

因此這一輪的核心不是微調，而是 **補齊 Android shell 與 PWA 基礎骨架**。

## 架構策略

### 1. Web 仍是單一真實來源

仍以現有 Web 前端作為唯一 UI 主體，不複製第二套 Android UI。

也就是：

- Web 端照常 build
- Android shell 直接承載 build 結果

### 2. Android 以殼層容器為主

Android 端第一輪只建立：

- `Capacitor` 容器
- Android Studio 可開的工程
- 對應的 app metadata

### 3. PWA 作為底層安裝能力

PWA 在這一輪的目標不是完整離線產品，而是：

- 補齊 manifest
- 補最小可安裝條件
- 補 service worker 基礎

### 4. 保持相容，不重寫業務流程

既有：

- 排班
- 庫存
- 房間
- 採購入庫
- 補貨預警

都不應因 Android 適配而被重新實作。

## 關鍵模組

### 模組 A：Capacitor 配置

至少包含：

- app id
- app name
- web build 目錄
- Android sync 目標

這一層負責把前端產物掛進 Android 容器。

### 模組 B：Android 工程骨架

至少要能：

- 由 Capacitor 生成或同步
- 在 Android Studio 開啟
- 執行基本 debug run

第一輪不要求複雜原生程式碼，只要求工程可用。

### 模組 C：PWA 基礎能力

至少包含：

- `manifest.json` 完整化
- icons / name / display / theme color 對齊
- service worker 基本策略

### 模組 D：路徑與啟動相容

要確認：

- `vite build` 輸出能被 Android 容器正確載入
- 首頁路徑與資產路徑不會在 WebView 中失效
- refresh / reload 不會造成白屏或資源找不到

## UI / 使用者體驗原則

第一輪不追求重新設計 mobile UI，只要求：

- 畫面可正常載入
- 主要流程可操作
- 不出現明顯容器級錯誤

若後續有需要，再進下一輪做：

- Android tablet 優化
- 直式 / 橫式佈局優化
- 觸控 hit area 微調

## PWA 策略

第一輪只做「最小可安裝能力」，不做完整離線業務承諾。

也就是：

- 安裝入口合理
- manifest 正確
- service worker 能支撐基礎靜態資產快取

但不保證：

- 所有業務操作可離線完成
- 離線資料一致性
- 背景同步

## Android 策略

第一輪 Android 的完成標準是：

- 工程可建立
- 可 sync
- 可在 Android Studio 開啟
- 可執行到 App 首頁

而不是：

- 已上架
- 已完成所有原生功能

## 路由與資源策略

要特別注意以下問題：

- `base` 路徑
- 靜態資源引用
- `manifest` 與 icon 路徑
- WebView 內 reload 行為

第一輪原則：

- 優先保持 Web build 路徑簡單
- 若需要，局部調整 `vite.config.ts`
- 避免為 Android 特地分叉第二份 build pipeline

## 權限策略

第一輪只處理 Android 容器最基本需求。

不主動加入新權限，除非：

- 容器啟動必需
- 明確有現成功能已依賴

也就是說，第一輪不預設加入：

- Camera
- Bluetooth
- Storage 全權限
- Notification

避免過度申請權限。

## 文件交付

這一輪必須補一份操作文件，至少包含：

- 如何安裝依賴
- 如何 build web
- 如何 sync Android
- 如何用 Android Studio 開啟
- 如何做本機 debug

若有必要，也可補：

- 常見錯誤排查
- build 產物位置

## 錯誤與邊界

### 邊界 1：只有 manifest，沒有 service worker

這代表目前只能算部分 PWA。  
第一輪要補齊最小 installability。

### 邊界 2：Web build 可用，但 Android shell 資產路徑錯誤

若出現：

- 白屏
- icon / js / css 載不到

需優先從：

- Vite build path
- Capacitor webDir
- 靜態資源路徑

這三塊排查。

### 邊界 3：本機能跑 Web，但 Android Studio 無法開

第一輪要保證：

- 工程目錄存在
- 依賴與配置最小可用

### 邊界 4：PWA 與 Capacitor 配置彼此衝突

原則是：

- 以 Web build 為單一來源
- 不為兩套安裝方式維護兩套入口

### 邊界 5：功能需要原生能力

若後續某些流程真的需要：

- 原生列印
- 原生藍牙
- 原生相機

應另開下一輪 spec，不把它塞進這一輪 Android 適配。

## 測試與驗證範圍

至少包含：

- web build 成功
- lint 成功
- 現有測試不被破壞
- Capacitor 配置可讀
- Android 工程可生成 / sync
- PWA 基礎條件成立

若這輪能額外做到：

- 本機 Android debug 成功

可視為加分，但不是 spec 中唯一驗收標準。

## 建議實作切分

1. 補 Android / PWA 相關依賴與配置
2. 對齊 `manifest`、icons、theme 與基本 service worker
3. 建立 / 同步 Android 工程
4. 修正路由、資源與 build 相容性
5. 補 Android 操作文件
6. 做完整驗證

## 預期交付結果

完成後，專案會從目前的：

- 可在 Web build
- 有基本 manifest

升級成：

- 可作為 PWA 安裝
- 可包進 Android shell
- 可在 Android Studio 開啟與調試

也就是讓這套已完成度很高的 POS / 營運前端，正式具備 Android 交付的第一層基礎。
