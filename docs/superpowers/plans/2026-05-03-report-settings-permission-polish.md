# Report Settings Permission Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Polish Dashboard, Settings, permission feedback, and subscription status so management users can read system state faster and understand what is available, restricted, or urgent at a glance.

**Architecture:** Reuse existing analytics and permission helpers as the source of truth, then improve presentation and feedback in `DashboardView` and `SettingsView`. Add only small helper-level tests where needed for summary clarity and keep permission logic centralized in current access utilities.

**Tech Stack:** React, TypeScript, existing dashboard/settings/access helpers, Vitest

---

## File Structure

- Modify: `src/lib/storeKpiHome.test.ts`
  - Responsibility: cover summary and attention-friendly dashboard behavior
- Modify: `src/lib/ownerBusinessHome.test.ts`
  - Responsibility: cover store health/risk output already used by owner cards
- Modify: `src/lib/settingsAccess.test.ts`
  - Responsibility: verify visible settings tabs and high-frequency access rules
- Modify: `src/modules/Views.tsx`
  - Responsibility: polish `DashboardView` and `SettingsView` summaries, state cards, quick actions, and restriction feedback

### Task 1: Add Failing Tests For Management-Friendly Summaries

**Files:**
- Modify: `src/lib/storeKpiHome.test.ts`
- Modify: `src/lib/ownerBusinessHome.test.ts`
- Modify: `src/lib/settingsAccess.test.ts`

- [ ] **Step 1: Add store KPI attention summary expectation**

Append to `src/lib/storeKpiHome.test.ts`:

```ts
it('returns a compact alert total for dashboard attention cards', () => {
  const home = buildStoreKpiHome(
    [
      { id: 'A1', store_id: 'STORE-001', status: 'CONFIRMED', assignedStaffId: null },
      { id: 'A2', store_id: 'STORE-001', status: 'CONFLICT', assignedStaffId: 'S1' }
    ],
    [],
    [],
    [],
    [{ id: 'I1', store_id: 'STORE-001', stock: 1, alertLevel: 3 }],
    { id: 'STORE-001', name: 'KL' }
  );

  expect(home.alerts.totalAttentionItems).toBeGreaterThan(0);
});
```

- [ ] **Step 2: Add owner home risk total expectation**

Append to `src/lib/ownerBusinessHome.test.ts`:

```ts
it('returns a total risk count for quick owner summary cards', () => {
  const home = buildOwnerBusinessHome(
    [{ id: 'STORE-001', name: 'KL' }],
    [{ id: 'A1', store_id: 'STORE-001', assignedStaffId: null, status: 'CONFIRMED' }],
    [],
    [{ id: 'R1', store_id: 'STORE-001', status: 'OCCUPIED' }],
    [],
    [{ id: 'I1', store_id: 'STORE-001', stock: 1, alertLevel: 3 }]
  );

  expect(home.summary.totalRiskCount).toBeGreaterThan(0);
});
```

- [ ] **Step 3: Add settings tab visibility expectation**

Append to `src/lib/settingsAccess.test.ts`:

```ts
it('keeps billing visible for admin and owner only', () => {
  expect(getVisibleSettingsTabs('Admin')).toContain('billing');
  expect(getVisibleSettingsTabs('Owner')).toContain('billing');
  expect(getVisibleSettingsTabs('Manager')).not.toContain('billing');
});
```

- [ ] **Step 4: Run tests to verify they fail**

Run:

```bash
npm test -- src/lib/storeKpiHome.test.ts src/lib/ownerBusinessHome.test.ts src/lib/settingsAccess.test.ts
```

Expected:

- FAIL because the new summary fields do not exist yet

### Task 2: Implement Minimal Summary Fields In Existing Helpers

**Files:**
- Modify: `src/lib/storeKpiHome.ts`
- Modify: `src/lib/ownerBusinessHome.ts`

- [ ] **Step 1: Add total attention items to store KPI home**

Update `src/lib/storeKpiHome.ts` so `alerts` also includes:

```ts
totalAttentionItems:
  conflictedAppointments +
  unassignedAppointments +
  noAvailableTherapistAppointments +
  lowStockItems
```

- [ ] **Step 2: Add total risk count to owner business home**

Update `src/lib/ownerBusinessHome.ts` so `summary` also includes:

```ts
totalRiskCount: storeRisks.reduce(
  (sum: number, risk: any) =>
    sum +
    Number(risk.conflictedAppointments || 0) +
    Number(risk.unassignedAppointments || 0) +
    Number(risk.lowStockItems || 0) +
    (risk.lowVacancy ? 1 : 0),
  0
)
```

- [ ] **Step 3: Run tests to verify helper summaries pass**

Run:

```bash
npm test -- src/lib/storeKpiHome.test.ts src/lib/ownerBusinessHome.test.ts src/lib/settingsAccess.test.ts
```

Expected:

- PASS

### Task 3: Polish DashboardView

**Files:**
- Modify: `src/modules/Views.tsx`

- [ ] **Step 1: Add clearer overview cards**

In `DashboardView`, add summary cards for:

- 当前分店 / 当前角色
- 当前版本
- 总风险数（owner/admin）
- 待关注总数（manager/store）

Use existing `subscriptionBadge`, `ownerBusinessHome.summary.totalRiskCount`, and `storeKpiHome.alerts.totalAttentionItems`.

- [ ] **Step 2: Strengthen owner risk section**

In owner cards:

- show `總風險數`
- make `低庫存 / 未分配 / 衝突 / 可用房偏少` easier to scan
- keep the quick jump buttons

- [ ] **Step 3: Strengthen manager/store attention cards**

In store KPI and manager board:

- add a stronger summary banner for unresolved items
- show quick text such as:
  - `需即時處理`
  - `今日無阻塞`

- [ ] **Step 4: Make report export restrictions clearer**

For export buttons:

- keep current logic
- change alerts to clearer user-facing text explaining:
  - role restriction
  - free-plan restriction
  - missing PIN restriction

- [ ] **Step 5: Keep empty states more operational**

Replace generic empty state copy with clearer operational messages where appropriate:

- `目前沒有可顯示的分店資料`
- `目前沒有待處理預約`
- `目前沒有可顯示的風險資料`

### Task 4: Polish SettingsView

**Files:**
- Modify: `src/modules/Views.tsx`

- [ ] **Step 1: Add a top settings state summary**

At the top of `SettingsView`, add a compact summary strip showing:

- 當前分店
- 目前方案
- 稅率
- 可切換分店 / 不可切換分店

- [ ] **Step 2: Emphasize high-frequency settings**

In the `main` tab:

- visually highlight:
  - 排班預設入口
  - 目前方案
  - 收銀班次清算
  - 稅率設定

with clearer state text and role-aware hints

- [ ] **Step 3: Improve shop tab clarity**

In `shop`:

- make current store context more prominent
- keep the store switch restriction text
- add clearer “總部可新增分店” hint for admins/owners

- [ ] **Step 4: Improve billing tab status clarity**

In `billing`:

- clearly distinguish current active plan
- show `高級功能 / 可導出 / 稅務報表` state as readable tags

- [ ] **Step 5: Improve role-restricted setting actions**

Where actions are blocked by role:

- keep existing logic
- use clearer text, e.g.
  - `目前角色不可修改總部級設定`
  - `目前帳號已綁定門店，不可切換其他分店`

### Task 5: Verify Dashboard + Settings + Permission Polish

**Files:**
- Verify: `src/modules/Views.tsx`
- Verify: `src/lib/storeKpiHome.ts`
- Verify: `src/lib/ownerBusinessHome.ts`
- Verify: `src/lib/settingsAccess.ts`

- [ ] **Step 1: Run focused tests**

Run:

```bash
npm test -- src/lib/storeKpiHome.test.ts src/lib/ownerBusinessHome.test.ts src/lib/settingsAccess.test.ts src/lib/actionAccess.test.ts src/lib/roleAccess.test.ts
```

Expected:

- PASS

- [ ] **Step 2: Run lint**

Run:

```bash
npm run lint
```

Expected:

- PASS

- [ ] **Step 3: Run build**

Run:

```bash
npm run build
```

Expected:

- PASS

- [ ] **Step 4: Manual checklist**

Confirm from code that:

- dashboard risk/attention summaries are clearer
- settings top summary exists
- plan/subscription state is easier to read
- blocked actions explain why more clearly

- [ ] **Step 5: Commit**

If git is available:

```bash
git add src/modules/Views.tsx src/lib/storeKpiHome.ts src/lib/storeKpiHome.test.ts src/lib/ownerBusinessHome.ts src/lib/ownerBusinessHome.test.ts src/lib/settingsAccess.test.ts
git commit -m "feat: polish dashboard settings and permissions"
```

Otherwise skip and report the real environment constraint.
