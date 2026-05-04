# Appointment Customer VIP Staff Agent Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Polish appointment, customer, VIP, staff, and agent workflows into a clearer commercial management workspace with stronger summaries, filters, and quick actions.

**Architecture:** Reuse existing appointment, therapist, and role helpers as the source of truth, then improve the management surfaces in `Views.tsx` and `CustomerManagement.tsx`. Keep changes mostly in the UI layer: add readable summary cards, better list state, clearer status chips, and quick contextual actions while preserving store scope and current data shapes.

**Tech Stack:** React, TypeScript, Framer Motion, existing appointment/therapist/role helper tests

---

## File Structure

- Modify: `src/lib/appointmentMappers.test.ts`
  - Responsibility: cover appointment list friendliness and preserved customer-facing context
- Modify: `src/lib/therapistSummary.test.ts`
  - Responsibility: cover therapist availability/summary fields used by staff cards
- Modify: `src/lib/therapistWorkspace.test.ts`
  - Responsibility: cover service queue ordering and assigned room visibility
- Modify: `src/components/CustomerManagement.tsx`
  - Responsibility: improve CRM summary cards, search experience, and customer/VIP readability
- Modify: `src/modules/Views.tsx`
  - Responsibility: improve appointment, VIP, staff, and agent summary sections

### Task 1: Add Failing Tests For More Readable People/Appointment Summaries

**Files:**
- Modify: `src/lib/appointmentMappers.test.ts`
- Modify: `src/lib/therapistSummary.test.ts`
- Modify: `src/lib/therapistWorkspace.test.ts`

- [ ] **Step 1: Add appointment mapper expectation for pax preservation**

Append to `src/lib/appointmentMappers.test.ts`:

```ts
it('預約轉待處理訂單時應保留 pax 供前台摘要使用', () => {
  const appt = {
    id: 'AP-2',
    name: 'Bella',
    pax: '3',
    time: '18:30',
    store_id: 'STORE-001'
  };

  const order = appointmentToPendingOrder(appt as any);
  expect(order.pax?.total).toBe(3);
});
```

- [ ] **Step 2: Add therapist summary expectation for availability label fields**

Append to `src/lib/therapistSummary.test.ts`:

```ts
it('提供今日摘要欄位供員工卡片顯示', () => {
  const today = new Date().toISOString();
  const orders = [
    {
      id: 'O1',
      timestamp: today,
      grandTotal: 120,
      status: 'paid',
      items: [{ assignedStaff: [{ staffId: 'EMP-T1' }] }]
    }
  ];

  const summary = buildTherapistSummary(orders as any[], { id: 'EMP-T1' } as any, 55);
  expect(summary.todayOrders).toBe(1);
  expect(summary.todaySales).toBe(120);
});
```

- [ ] **Step 3: Add therapist queue summary expectation**

Append to `src/lib/therapistWorkspace.test.ts`:

```ts
it('技師隊列第一筆應可作為當前待處理摘要', () => {
  const orders = [
    {
      id: 'O2',
      status: 'pending_room',
      timestamp: new Date('2026-01-01T11:00:00Z').toISOString(),
      items: [{ name: 'Foot', assignedStaff: [{ staffId: 'EMP-T1', name: 'Therapist A' }] }]
    }
  ];

  const queue = getTherapistServiceQueue(orders as any[], { id: 'EMP-T1' } as any);
  expect(queue[0]?.status).toBe('pending_room');
});
```

- [ ] **Step 4: Run tests to verify red state**

Run:

```bash
npm test -- src/lib/appointmentMappers.test.ts src/lib/therapistSummary.test.ts src/lib/therapistWorkspace.test.ts
```

Expected:

- FAIL only if the mapper does not preserve pax summary yet
- If therapist tests already pass, continue without helper changes there

### Task 2: Implement Minimal Helper Support For Appointment Summary

**Files:**
- Modify: `src/lib/appointmentMappers.ts`

- [ ] **Step 1: Preserve pax summary when mapping appointment to pending order**

Update `appointmentToPendingOrder` so the returned object includes:

```ts
pax: {
  total: Number(appt.pax || 0),
  m: Number(appt.paxM || 0),
  f: Number(appt.paxF || 0)
}
```

Use `0` defaults if the source fields are absent.

- [ ] **Step 2: Run tests to verify green**

Run:

```bash
npm test -- src/lib/appointmentMappers.test.ts src/lib/therapistSummary.test.ts src/lib/therapistWorkspace.test.ts
```

Expected:

- PASS

### Task 3: Polish CustomerManagement

**Files:**
- Modify: `src/components/CustomerManagement.tsx`

- [ ] **Step 1: Add top summary cards**

Add cards for:

- 總顧客數
- VIP / Gold 顧客數
- 錢包餘額總額
- 最近新增顧客數

Use current customer data only. “最近新增” can mean customers created in the past 30 days.

- [ ] **Step 2: Improve search and filter readability**

Keep the current search box, but add quick filter chips:

- 全部
- VIP
- Agent
- 有錢包餘額

Drive these via lightweight local state.

- [ ] **Step 3: Improve customer cards**

Each customer card should more clearly show:

- 顧客類型
- 會員層級
- 積分
- 錢包
- 建立時間

Use clearer Chinese labels rather than mostly English CRM branding copy.

- [ ] **Step 4: Improve empty state**

Replace the current empty text with an operational message:

```tsx
目前沒有符合條件的顧客資料
```

- [ ] **Step 5: Keep add-customer modal but localize workflow copy**

Keep the existing add flow, but make the visible labels clearer for store usage:

- 顧客名稱
- 手機號碼
- 帳號類型
- 會員層級

### Task 4: Polish Appointment / VIP / Staff / Agent Sections In Views

**Files:**
- Modify: `src/modules/Views.tsx`

- [ ] **Step 1: Appointment summary**

In `AppointmentView`, add a compact summary strip showing:

- 今日預約數
- 未分配數
- 衝突數
- 待處理數

derived from the existing appointment collection already scoped to current store.

- [ ] **Step 2: VIP summary**

In `VIPView`, add summary cards for:

- VIP 數
- Gold / 高級會員數
- 最近到店顧客數（if derivable from current order history/customer fields）
- 錢包總額

If some fields are unavailable, use only data already present instead of inventing new storage.

- [ ] **Step 3: Staff cards**

In `StaffView`, improve cards so each staff block shows:

- 狀態（在崗 / 忙碌 / 離線 if derivable）
- 技能摘要
- 今日訂單數 / 今日銷售額 if therapist summary applies
- 當前房間 if assigned

Use existing `buildTherapistSummary` and `getTherapistAssignedRoom`.

- [ ] **Step 4: Agent summary**

In `AgentManagementView`, add top summary cards and clearer row labels for:

- Agent 總數
- 活躍 Agent 數（if derivable from existing list flags or linked customers; otherwise use total only)
- 關聯顧客 / 表現摘要 if available

Do not invent backend-only concepts; stay within existing data.

- [ ] **Step 5: Add clearer quick-action copy**

Across these views, replace overly abstract English-heavy button text with clearer operational text.

Examples:

- `Access CRM` -> `查看顧客資料`
- abstract “hub” labels -> direct role/task labels

### Task 5: Verify Group A Polish

**Files:**
- Verify: `src/components/CustomerManagement.tsx`
- Verify: `src/modules/Views.tsx`
- Verify: `src/lib/appointmentMappers.ts`

- [ ] **Step 1: Run focused tests**

Run:

```bash
npm test -- src/lib/appointmentMappers.test.ts src/lib/therapistSummary.test.ts src/lib/therapistWorkspace.test.ts src/lib/roleDataAccess.test.ts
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

- appointment summary is easier to read
- customer search/filter is clearer
- VIP/customer cards show more business-friendly information
- staff cards surface status, skills, and queue context more clearly
- agent area reads more like a management zone than a raw list

- [ ] **Step 5: Commit**

If git is available:

```bash
git add src/lib/appointmentMappers.ts src/lib/appointmentMappers.test.ts src/components/CustomerManagement.tsx src/modules/Views.tsx
git commit -m "feat: polish appointment customer and staff workflows"
```

Otherwise skip and report the real environment constraint.
