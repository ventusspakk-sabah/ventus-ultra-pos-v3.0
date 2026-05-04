# GitHub APK Build Design

## 1. 背景

目前專案已完成：

- Web 前端功能主體
- Capacitor Android shell
- `npm run android:sync`
- Android Studio 本地打包基線

但使用者希望拿到「100% 自己應用程式內容」的 APK，又不想被本機 Android Studio / Gradle 環境卡住。因此需要補一條更穩定、可重複、對使用者更省事的 APK 產出路徑。

最合適的方案是：

- 使用 GitHub Actions
- 由雲端自動建構 Android debug APK
- 讓使用者直接從 GitHub Actions 下載 APK 產物

## 2. 目標

本次設計的目標是建立一條最小可行的 GitHub APK 自動建構流程，使使用者上傳專案到 GitHub 後，可以直接在 Actions 中產出 APK。

具體目標：

- 產出的 APK 必須來自目前這個專案本體
- 不重寫 UI、不縮減功能、不建立另一套行動版
- 使用 GitHub Actions 自動完成 Node / Android 建構
- 產出可下載的 `debug APK`
- 讓使用者不必依賴本機 Android Studio 才能拿到 APK

## 3. 非目標

本次不處理以下範圍：

- 不做 Play Store 上架流程
- 不做 release signing / keystore 管理
- 不做正式 release APK / AAB 發布
- 不改業務功能
- 不改前端 UI
- 不處理原生功能深化，例如推播、背景服務、相機或藍牙整合

## 4. 設計原則

### 4.1 100% 應用程式內容一致

APK 必須直接來自目前專案：

- 同一套前端畫面
- 同一套業務邏輯
- 同一套資產與 Android shell

也就是說，GitHub Actions 的工作只是「自動建構」，不是「重做一個 App」。

### 4.2 最小可行交付

先只產出：

- `debug APK`

原因：

- 最容易成功
- 不需要 keystore / secrets
- 最適合快速驗證、內部安裝、門店試跑

### 4.3 對本機與雲端都安全

工作流應盡量利用現有專案結構：

- `npm install`
- `npm run android:sync`
- `android/gradlew assembleDebug`

避免引入額外複雜流程，以免本地與雲端行為分叉。

## 5. 方案選型

### 方案 A：GitHub Actions 產出 Actions Artifact

做法：

- 在 `.github/workflows/` 下新增 workflow
- 支援手動觸發
- 在 GitHub runner 上完成 Android debug APK 建構
- 上傳 `app-debug.apk` 為 Actions artifact

優點：

- 最簡單
- 下載路徑清楚
- 不需要 release 流程
- 最符合這次「先拿到 100% 自己 App 的 APK」目標

缺點：

- 產物保存在 Actions，需要從 Actions 頁面下載

### 方案 B：GitHub Actions + Release 附件

做法：

- 構建後自動建立 GitHub Release
- 把 APK 當附件掛上去

優點：

- 發布形式更正式

缺點：

- 需要處理版本與 release 節奏
- 超出這次最小範圍

### 方案 C：GitHub Actions + 簽名發佈

做法：

- 追加 keystore、密碼、Secrets、簽名與 release build

優點：

- 更接近正式發佈版

缺點：

- 成本高
- 配置多
- 超出這次最小範圍

### 最終選擇

採用 `方案 A：GitHub Actions 產出 Actions Artifact`。

## 6. 實作設計

### 6.1 新增 Workflow

新增：

- `.github/workflows/android-debug-apk.yml`

Workflow 應包含：

- `workflow_dispatch`
  - 允許使用者在 GitHub 頁面手動執行
- 可選擇是否加上 `push`
  - 建議至少支援主分支 push 後自動構建

### 6.2 建構步驟

Workflow 主要步驟如下：

1. checkout 原始碼
2. 設定 Node.js
3. 安裝 npm 依賴
4. 執行 `npm run android:sync`
5. 設定 Java
6. 進入 `android/`
7. 執行 `./gradlew assembleDebug`
8. 上傳 APK artifact

### 6.3 產物路徑

預期上傳的 APK 路徑：

- `android/app/build/outputs/apk/debug/app-debug.apk`

### 6.4 Java / Android 版本

Workflow 中要明確設定 Java 版本，避免 runner 默認版本不一致造成建構失敗。

原則：

- 以能配合目前 Android / Gradle wrapper 的穩定版本為準
- 保持 workflow 內容清楚可讀，不引入不必要矩陣建構

## 7. 穩定性處理

### 7.1 Gradle wrapper timeout

目前專案的 `android/gradle/wrapper/gradle-wrapper.properties` 使用：

- `networkTimeout=10000`

這在雲端 runner 上可能太短，容易因網路抖動失敗。

因此本次應評估是否把 timeout 調高，用於提升 GitHub Actions 建構成功率。

調整原則：

- 只針對下載穩定性
- 不變更專案功能
- 不影響最終 APK 內容

### 7.2 保持流程單純

只建構 debug APK，不加入：

- release job
- 多平台矩陣
- cache 微調優化
- artifact 重命名複雜邏輯

避免一開始就把工作流做得太重。

## 8. 文件設計

建議補一份簡短說明文件，供使用者照著操作：

- 如何把專案上傳到 GitHub
- 如何在 `Actions` 頁面手動執行 workflow
- 如何下載 APK artifact

文件應聚焦使用步驟，不展開 CI/CD 原理。

## 9. 驗證策略

本次驗證分兩層：

### 9.1 本地靜態驗證

- workflow YAML 結構正確
- 使用到的命令與現有專案一致
- 檔案路徑與現有 Android 專案一致

### 9.2 GitHub 執行驗證

實際上傳到 GitHub 後，使用者應能：

1. 看到 workflow 出現在 Actions
2. 手動執行 workflow
3. 在成功執行後下載 `app-debug.apk`

本地環境不要求真的完成雲端建構，因為最終建構發生在 GitHub runner。

## 10. 風險與控制

### 風險 1：使用者誤以為 debug APK 是商店正式版

控制方式：

- 文件中明確寫為 `debug APK`
- 說明此版本適合內部安裝、驗證、試跑

### 風險 2：GitHub runner 第一次建構耗時或偶發失敗

控制方式：

- 簡化 workflow
- 調整 Gradle timeout
- 優先保證可重跑性，不追求首版就最優化

### 風險 3：使用者誤解為「重做 App」

控制方式：

- 全程明確表述：這是同一專案的自動建構流程
- 不建立第二套 Android 專案

## 11. 完成定義

以下條件全部成立，視為本輪完成：

- 已新增 GitHub Actions workflow
- workflow 目標明確為產出 `debug APK`
- 如有需要，已補簡短 GitHub 使用說明
- 工作流命令與現有專案命令一致
- 設計上能讓使用者在 GitHub 上直接下載 APK 產物
- 沒有擴張到 release / signing / 商店上架範圍

## 12. 執行備註

- 若之後要走正式商用發佈，可在下一輪再擴充：
  - keystore
  - release signing
  - AAB
  - GitHub Release
  - 商店上架流程

- 目前這一輪只解決：
  - 「100% 使用現有專案內容」
  - 「自動產出可下載 APK」
  - 「不依賴本機 Android Studio 才能拿到成品」
