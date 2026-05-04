# Delivery Refresh Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refresh the delivery documents so they accurately reflect the current shipped scope, latest verification results, and Android delivery readiness.

**Architecture:** This is a documentation-only update. The work touches the internal delivery summary and the customer-facing delivery message, aligning both with the already-implemented stocktake, purchase receiving, restock alert, and Android adaptation scope while preserving only factually verified statements.

**Tech Stack:** Markdown, existing project docs, current verification outputs

---

## File Structure

- Modify: `delivery-summary.md`
  - Responsibility: internal delivery baseline, capability map, verification status, acceptance checklist, handoff wording
- Modify: `delivery-message-client.md`
  - Responsibility: customer / owner-facing delivery wording in short, formal, and chat-style variants
- Reference: `docs/android-setup.md`
  - Responsibility: source of truth for Android Studio sync/open workflow wording
- Reference: `docs/superpowers/specs/2026-05-02-delivery-refresh-design.md`
  - Responsibility: approved scope and wording boundaries for this refresh

### Task 1: Refresh Internal Delivery Summary

**Files:**
- Modify: `delivery-summary.md`
- Reference: `docs/android-setup.md`
- Reference: `docs/superpowers/specs/2026-05-02-delivery-refresh-design.md`

- [ ] **Step 1: Update the delivery status section**

Replace the outdated verification snapshot so the section states:

```md
## 交付状态

- 完成度估计：当前仓库已经覆盖正式交付所需的核心业务流、库存深化流程、补货预警与 Android 适配基线，已可作为正式交付候选版。
- 当前版本状态：可用于客户验收、内部交接、Web 部署与 Android Studio 打包验证。
- 本次会话核验结果：
  - `npm test`：通过，48 个测试文件、161 个测试全部通过。
  - `npm run lint`：通过，`tsc --noEmit` 无报错。
  - `npm run build`：通过，Vite 生产构建成功。
  - `npm run android:sync`：通过，Android shell 与 Web 资源同步成功。
- 构建备注：生产构建仍有 chunk size warning，但不阻塞当前交付，属于后续效能优化项。
```

- [ ] **Step 2: Expand the completed capability map**

Add the newly shipped capability blocks into the existing feature map:

```md
- 库存深化：
  - `src/lib/stocktake.ts` 已支持盘点建立、差异结算与 `STOCKTAKE_ADJUST` 流水写入。
  - `src/lib/purchaseReceiving.ts` 已支持供应商建立、采购单、部分到货、超收到货阻断与 `PURCHASE_IN` 入库。
  - `src/lib/restockAlert.ts` 已支持补货预警分级、建议补货量、批量选择与补货采购草稿转换。
  - `src/modules/Views.tsx` 已接入盘点、采购收货、补货预警与最近异动串接。
```

And add the Android capability block:

```md
### Web / Android 交付基线

- Android 适配：
  - `capacitor.config.ts`、`android/` 与 `package.json` scripts 已提供 Capacitor Android shell 与同步命令。
  - `public/manifest.json`、`public/icons/`、`public/sw.js` 与 `index.html` 已提供基础 PWA 安装与本地图标资源。
  - `docs/android-setup.md` 已提供 Android Studio 的 build / sync / open 流程说明。
```

- [ ] **Step 3: Strengthen the acceptance checklist**

Add or refresh checklist bullets so they explicitly cover:

```md
- [x] 盘点
  - 已有盘点建立、差异调整与盘点完成写账能力。
  - 依据：`src/lib/stocktake.test.ts` 通过。
- [x] 採購入库
  - 已有供应商、采购单、部分收货、超收阻断与采购入库流水。
  - 依据：`src/lib/purchaseReceiving.test.ts` 通过。
- [x] 补货预警
  - 已有预警分级、建议补货量、补货摘要与一键带入采购草稿。
  - 依据：`src/lib/restockAlert.test.ts` 通过。
- [x] Android 适配
  - 已有 Capacitor Android shell、PWA 基线资源与 Android Studio 同步流程。
  - 依据：`npm run android:sync` 通过，`docs/android-setup.md` 已交付。
```

- [ ] **Step 4: Refresh delivery wording and next-step wording**

Update the closing sections so they say the current version is suitable for:

```md
### 对外说法

目前版本已完成门店 POS、房态派房、预约排班、库存操作、盘点、採購入库、补货预警、门店 KPI、跨店经营视角与多角色权限控制，并已完成 Web 建置与 Android Studio 同步验证，可作为正式验收与交付版本使用。

### 对内交接说法

当前仓库建议以 `delivery-summary.md`、`delivery-message-client.md` 与 `docs/android-setup.md` 作为最新交付基线。后续若继续推进，优先处理前端拆包、Android 原生能力深化、真实支付/打印 provider 接入与自动化验收，不再在当前交付基线上扩张新业务范围。
```

- [ ] **Step 5: Verify the document content**

Read `delivery-summary.md` after editing and confirm:

- latest verification numbers are `48` files / `161` tests
- Android wording is described as adaptation baseline, not exaggerated as full native customization
- stocktake / purchase receiving / restock alert are all present
- no unverified statements or placeholders remain

Expected result: the file can be used directly as the new internal delivery baseline.

### Task 2: Refresh Customer-Facing Delivery Message

**Files:**
- Modify: `delivery-message-client.md`
- Reference: `delivery-summary.md`

- [ ] **Step 1: Update the short message version**

Replace the short version so it includes the latest current-scope wording:

```md
您好，這一版多門店系統的核心功能已完成，現已進入可正式交付狀態。

本次已完成的重點包含：

- 多門店資料隔離與分店切換
- 預約、訂單、房間、庫存與報表按店管理
- 排班衝突提示、店經理調度板與房間監控調度
- 盤點、採購入庫與補貨預警
- 店經理首頁與老闆跨店經營首頁
- Web 正式建置驗證與 Android Studio 打包 / 同步基線

目前系統已完成測試、型別檢查、正式建置與 Android 同步驗證，可作為正式交付版使用。
```

- [ ] **Step 2: Update the formal delivery version**

Refresh the formal version so section lists explicitly include:

```md
- 盤點流程
- 採購入庫流程
- 補貨預警與補貨採購草稿
- Android 適配基線（Capacitor shell、manifest/icons、service worker、Android Studio 同步流程）
```

And keep the status section aligned with factual verification only:

```md
本版本已完成最終驗證：

- 測試通過
- 型別檢查通過
- 正式建置通過
- Android 同步通過
```

- [ ] **Step 3: Update the chat-style send version**

Replace the last version with concise wording like:

```md
您好，目前這套多門店系統已完成本階段交付，核心功能包含多門店管理、預約、訂單、房間調度、庫存操作、盤點、採購入庫、補貨預警、店經理首頁和老闆跨店總覽。

這一版也已完成測試、型別檢查、正式建置，以及 Android Studio 同步驗證，現在已可作為正式交付版本使用。
```

- [ ] **Step 4: Verify tone and consistency**

Read `delivery-message-client.md` after editing and confirm:

- all three versions align with the refreshed delivery summary
- wording stays customer-facing and avoids internal implementation detail overload
- Android wording is clear but not overstated
- no outdated wording remains such as inventory scope stopping at `IN / OUT / LOSS`

Expected result: each version can be sent directly without additional editing.

### Task 3: Final Consistency Check

**Files:**
- Verify: `delivery-summary.md`
- Verify: `delivery-message-client.md`
- Reference: `docs/android-setup.md`

- [ ] **Step 1: Cross-check both documents against the approved spec**

Confirm the final documents satisfy the approved scope:

- only `delivery-summary.md` and `delivery-message-client.md` were changed
- latest features included: stocktake, purchase receiving, restock alert, Android adaptation
- latest verification included: `npm test`, `npm run lint`, `npm run build`, `npm run android:sync`
- non-blocking chunk size warning is described as optimization, not blocker

Expected result: full spec coverage with no scope creep.

- [ ] **Step 2: Confirm no extra deliverables were introduced**

Check that:

- no new release note file was added
- no checklist file was added
- no business logic files were modified

Expected result: this stays a minimal delivery refresh.

- [ ] **Step 3: Record environment note for execution**

When implementing, skip git commit steps if the workspace is still not a git repository. Do not fabricate commit output.

Expected result: the execution stays faithful to the actual environment.
