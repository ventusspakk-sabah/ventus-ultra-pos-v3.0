# ventus-ultra-pos-v3.0 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建立一個獨立的 `ventus-ultra-pos-v3.0` 版本，保留現有商業流程與功能，將整體前端重構成企業旗艦款、專業 POS 工作站風格。

**Architecture:** 採「另開版本 + 復用既有邏輯 + 重做前端殼層與主頁」策略。保留 `context / lib / services / server / android / workflows` 為功能基底，新增 v3 專屬的 theme、layout、workspace 組件與 view-model helpers，把目前單頁切 view 的結構改成工作站式 shell。

**Tech Stack:** React 19、TypeScript、Tailwind、Framer Motion、Vitest、既有 `usePos` 與既有 `src/lib/*` 純函式

---

## File Map

- New root: `/workspace/ventus-ultra-pos-v3.0`
- Keep: `server/**`, `server.ts`, `src/services/**`, `android/**`, `.github/workflows/**`
- Modify: `src/App.tsx`
- Modify: `src/modules/Views.tsx`
- Modify: `src/pages/RoomPage.tsx`
- Modify: `src/modules/Overlays.tsx`
- Modify: `src/components/modals/*`
- Add: `src/theme/v3/tokens.ts`
- Add: `src/theme/v3/status.ts`
- Add: `src/layouts/v3/AppShell.tsx`
- Add: `src/layouts/v3/Sidebar.tsx`
- Add: `src/layouts/v3/Topbar.tsx`
- Add: `src/layouts/v3/SummaryRail.tsx`
- Add: `src/components/v3/KpiCard.tsx`
- Add: `src/components/v3/WorkspacePanel.tsx`
- Add: `src/components/v3/StatusBadge.tsx`
- Add: `src/components/v3/ActionStrip.tsx`
- Add: `src/components/v3/PanelSection.tsx`
- Add: `src/components/v3/DataList.tsx`
- Add: `src/components/v3/EmptyState.tsx`
- Add: `src/lib/v3/moduleRegistry.ts`
- Add: `src/lib/v3/summaryRail.ts`
- Add: `src/lib/v3/posWorkbench.ts`
- Add: `src/lib/v3/roomWorkbench.ts`
- Add: `src/lib/v3/reportsCockpit.ts`
- Add: `src/lib/v3/shiftConsole.ts`
- Add: `src/lib/v3/customerWorkbench.ts`
- Add: `src/views/v3/OperationsHome.tsx`
- Add: `src/views/v3/PosWorkbench.tsx`
- Add: `src/views/v3/ReportsCockpit.tsx`
- Add: `src/views/v3/ShiftConsole.tsx`
- Add: `src/views/v3/CustomerWorkbench.tsx`
- Test: `src/lib/v3/moduleRegistry.test.ts`
- Test: `src/lib/v3/summaryRail.test.ts`
- Test: `src/lib/v3/posWorkbench.test.ts`
- Test: `src/lib/v3/roomWorkbench.test.ts`
- Test: `src/lib/v3/reportsCockpit.test.ts`
- Test: `src/lib/v3/shiftConsole.test.ts`
- Test: `src/lib/v3/customerWorkbench.test.ts`

## Task 1: 建立 v3.0 獨立版本

**Files:**
- Create: `/workspace/ventus-ultra-pos-v3.0`
- Verify: `package.json`, `android/**`, `.github/workflows/**`

- [ ] 複製 `ventus-ultra-pos-v2.0` 成 `ventus-ultra-pos-v3.0`
- [ ] 確認 `v2.0` 與 `v3.0` 可並存
- [ ] 不修改後端、資料庫 schema、Android 流程與 GitHub workflow 邏輯
- [ ] 先用 `npm run build` 驗證複製後的 `v3.0` 基線可用

## Task 2: 建立企業旗艦款 shell

**Files:**
- Create: `src/theme/v3/tokens.ts`
- Create: `src/theme/v3/status.ts`
- Create: `src/layouts/v3/AppShell.tsx`
- Create: `src/layouts/v3/Sidebar.tsx`
- Create: `src/layouts/v3/Topbar.tsx`
- Create: `src/layouts/v3/SummaryRail.tsx`
- Modify: `src/App.tsx`

- [ ] 先建立深色控制台主題 tokens 與狀態色語義
- [ ] 建立左側固定導航
- [ ] 建立上方全域狀態列
- [ ] 建立右側固定摘要欄
- [ ] 讓 `App.tsx` 只負責 auth/setup gate、view dispatch、shell 裝配與 overlay 掛載
- [ ] 用 `npm run build` 驗證 shell 接線不壞

## Task 3: 建立 v3 工作站資料組裝層

**Files:**
- Create: `src/lib/v3/moduleRegistry.ts`
- Create: `src/lib/v3/summaryRail.ts`
- Create: `src/lib/v3/posWorkbench.ts`
- Create: `src/lib/v3/roomWorkbench.ts`
- Create: `src/lib/v3/reportsCockpit.ts`
- Create: `src/lib/v3/shiftConsole.ts`
- Create: `src/lib/v3/customerWorkbench.ts`
- Test: `src/lib/v3/*.test.ts`

- [ ] 先寫 `moduleRegistry` failing tests
- [ ] 驗證模組順序、別名與角色可見性
- [ ] 再寫 `summaryRail` failing tests
- [ ] 驗證不同模組右側摘要欄資料
- [ ] 再寫 POS / Rooms / Reports / Shift / Customers 的 workbench failing tests
- [ ] 以最小實作通過測試，僅做前端資料整形，不動 domain 規則
- [ ] 跑 `npm test -- src/lib/v3/*.test.ts`

## Task 4: 重做首頁與 POS 工作站

**Files:**
- Create: `src/views/v3/OperationsHome.tsx`
- Create: `src/views/v3/PosWorkbench.tsx`
- Create: `src/components/v3/KpiCard.tsx`
- Create: `src/components/v3/WorkspacePanel.tsx`
- Create: `src/components/v3/ActionStrip.tsx`
- Modify: `src/App.tsx`

- [ ] 用工作站首頁取代目前 `DIRECTORY` 九宮格
- [ ] 首頁固定顯示門店、班次、當日營收、候位數、可用房、通知
- [ ] POS 改成三欄工作站：
- [ ] 左欄放商品與服務選擇
- [ ] 中欄放交易編排與購物車
- [ ] 右欄放客戶、人頭、付款、房間/技師摘要
- [ ] 保留 `orderService`、`setPayState + setOverlay('PAYMENT')`、`holdOrder` 等既有流程
- [ ] 用 `npm run build` 驗證主頁切換

## Task 5: 重做 Rooms 調度牆

**Files:**
- Modify: `src/pages/RoomPage.tsx`
- Create: `src/components/v3/StatusBadge.tsx`
- Create: `src/components/v3/DataList.tsx`

- [ ] 先寫 `roomWorkbench` failing tests
- [ ] 驗證 waiting queue、可派房、清潔警示、技師摘要
- [ ] 將房務主頁改成三欄：
- [ ] 左欄待派與候位
- [ ] 中欄房況監控牆
- [ ] 右欄技師與阻塞摘要
- [ ] 保留 `MONITOR / LAYOUT` 雙模式
- [ ] 保留 Therapist 專屬頁，但改成企業工位風格

## Task 6: 重做 Reports、Shift、Customers 主頁

**Files:**
- Create: `src/views/v3/ReportsCockpit.tsx`
- Create: `src/views/v3/ShiftConsole.tsx`
- Create: `src/views/v3/CustomerWorkbench.tsx`
- Modify: `src/App.tsx`

- [ ] Reports 改成管理駕駛艙
- [ ] 首屏先顯示 KPI、風險、趨勢、匯出入口次層化
- [ ] Shift / Cash 改成班次控制台
- [ ] 顯示預期現金、差異、阻擋原因、待收款/未完成單
- [ ] Customers 改成 CRM 工作台
- [ ] 保留選客回 POS 的既有路徑

## Task 7: 統一 modal、表格、卡片與互動細節

**Files:**
- Modify: `src/modules/Overlays.tsx`
- Modify: `src/components/modals/PaymentModal.tsx`
- Modify: `src/components/modals/*`
- Create: `src/components/v3/PanelSection.tsx`
- Create: `src/components/v3/EmptyState.tsx`

- [ ] 統一 modal surface、header、footer、風險區與主 CTA
- [ ] 付款 modal 改成工作站面板式
- [ ] 退款、刪除、關班阻擋、PIN 驗證做危險操作視覺語義
- [ ] 表格、卡片、空態、badge 視覺語言統一
- [ ] 針對 Android 觸控放大主要 CTA 與高頻按鈕

## Task 8: 回歸驗證與打包

**Files:**
- Verify: `src/context/PosContext.tsx`
- Verify: `src/lib/*.ts`
- Final deliverables: `/workspace/ventus-ultra-pos-v3.0`

- [ ] 跑 `npm test -- src/lib/v3/moduleRegistry.test.ts`
- [ ] 跑 `npm test -- src/lib/v3/summaryRail.test.ts`
- [ ] 跑 `npm test -- src/lib/v3/posWorkbench.test.ts`
- [ ] 跑 `npm test -- src/lib/v3/roomWorkbench.test.ts`
- [ ] 跑 `npm test -- src/lib/v3/reportsCockpit.test.ts`
- [ ] 跑 `npm test -- src/lib/v3/shiftConsole.test.ts`
- [ ] 跑 `npm test -- src/lib/v3/customerWorkbench.test.ts`
- [ ] 跑既有 domain tests：`validateHeadcount`、`roomMonitoring`、`storeKpiHome`、`roomLifecycle`
- [ ] 跑 `npm run lint`
- [ ] 跑 `npm run build`
- [ ] 確認 `v2.0` 未被污染
- [ ] 打包 `v3.0` 版本供安裝驗收

## Verification Commands

```bash
npm test -- src/lib/v3/moduleRegistry.test.ts
npm test -- src/lib/v3/summaryRail.test.ts
npm test -- src/lib/v3/posWorkbench.test.ts
npm test -- src/lib/v3/roomWorkbench.test.ts
npm test -- src/lib/v3/reportsCockpit.test.ts
npm test -- src/lib/v3/shiftConsole.test.ts
npm test -- src/lib/v3/customerWorkbench.test.ts
npm test -- src/lib/validateHeadcount.test.ts src/lib/roomMonitoring.test.ts src/lib/storeKpiHome.test.ts src/lib/roomLifecycle.test.ts
npm run lint
npm run build
```

## Acceptance

- [ ] 安裝後一眼明顯看出是新系統
- [ ] POS / Rooms / Reports 至少三個主模組呈現完全不同工作站風格
- [ ] 功能仍可對應原有商業流程
- [ ] 收銀、房務、班次、CRM、報表的高頻資訊固定可見
- [ ] `v2.0` 保留、`v3.0` 獨立存在
