# Store KPI Home Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a manager-facing store KPI home on `DASHBOARD` that summarizes current-store operations, risks, and quick actions.

**Architecture:** Derive a focused store-home view model from existing store-scoped data rather than adding new backend models. Reuse current scheduling, room, order, and inventory helpers to compute manager KPIs, health state, and follow-up actions, then render them above the existing manager scheduling board.

**Tech Stack:** React, TypeScript, Vitest, `PosContext`, existing store-scoped helpers and dashboard view

---

## File Map

- Create: `src/lib/storeKpiHome.ts`
  Responsibility: derive today summary, alerts, room/staff status, and health state.
- Create: `src/lib/storeKpiHome.test.ts`
  Responsibility: TDD coverage for KPI home calculations.
- Modify: `src/modules/Views.tsx`
  Responsibility: render KPI home cards in `AdminDashboardView`.
- Modify: `src/lib/managerSchedulingBoard.ts`
  Responsibility: no major change expected, only if reuse/coordination improves the dashboard composition.
- Modify: `src/App.tsx`
  Responsibility: no major logic change expected.

## Notes Before Implementation

- Follow `docs/superpowers/specs/2026-05-02-store-kpi-home-design.md`.
- Scope is current store only.
- Show KPI home only to `Manager`, `Admin`, and `Owner`.
- First iteration is operational KPI, not business intelligence.
- Do not add charts or trend views in this iteration.

### Task 1: Store KPI Helper Skeleton

**Files:**
- Create: `src/lib/storeKpiHome.ts`
- Test: `src/lib/storeKpiHome.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { buildStoreKpiHome } from './storeKpiHome';

describe('storeKpiHome', () => {
  it('builds today summary for current store only', () => {
    const home = buildStoreKpiHome(
      [{ id: 'A1', store_id: 'STORE-001' }, { id: 'A2', store_id: 'STORE-002' }],
      [
        { id: 'O1', store_id: 'STORE-001', status: 'completed', grandTotal: 120 },
        { id: 'O2', store_id: 'STORE-001', status: 'in_progress', grandTotal: 80 }
      ],
      [],
      [],
      [],
      { id: 'STORE-001' }
    );

    expect(home.summary.todayAppointments).toBe(1);
    expect(home.summary.completedOrders).toBe(1);
    expect(home.summary.inProgressServices).toBe(1);
    expect(home.summary.todayRevenue).toBe(120);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/storeKpiHome.test.ts`

Expected: FAIL with `Cannot find module './storeKpiHome'`

- [ ] **Step 3: Write minimal implementation**

```ts
export function buildStoreKpiHome(
  appointments: any[],
  orderHistory: any[],
  rooms: any[],
  staff: any[],
  inventory: any[],
  currentStore: { id?: string } | null | undefined
) {
  const scopedAppointments = appointments.filter((row: any) => !currentStore?.id || row.store_id === currentStore.id);
  const scopedOrders = orderHistory.filter((row: any) => !currentStore?.id || row.store_id === currentStore.id);

  return {
    summary: {
      todayAppointments: scopedAppointments.length,
      inProgressServices: scopedOrders.filter((row: any) => row.status === 'in_progress').length,
      completedOrders: scopedOrders.filter((row: any) => row.status === 'completed').length,
      todayRevenue: scopedOrders
        .filter((row: any) => row.status === 'completed')
        .reduce((sum: number, row: any) => sum + Number(row.grandTotal || row.total || 0), 0)
    },
    roomStatus: { vacant: 0, occupied: 0, cleaning: 0 },
    staffStatus: { onDuty: 0, break: 0, offDuty: 0 },
    alerts: [],
    health: '順暢'
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/storeKpiHome.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/storeKpiHome.ts src/lib/storeKpiHome.test.ts
git commit -m "feat: add store kpi home helper"
```

### Task 2: Room And Staff Status Counts

**Files:**
- Modify: `src/lib/storeKpiHome.ts`
- Modify: `src/lib/storeKpiHome.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/storeKpiHome.test.ts`:

```ts
it('counts room and staff status for current store', () => {
  const home = buildStoreKpiHome(
    [],
    [],
    [
      { id: 'R1', status: 'VACANT', store_id: 'STORE-001' },
      { id: 'R2', status: 'OCCUPIED', store_id: 'STORE-001' },
      { id: 'R3', status: 'CLEANING', store_id: 'STORE-001' }
    ],
    [
      { id: 'S1', dutyStatus: 'ON_DUTY', store_id: 'STORE-001' },
      { id: 'S2', dutyStatus: 'BREAK', store_id: 'STORE-001' },
      { id: 'S3', dutyStatus: 'OFF_DUTY', store_id: 'STORE-001' }
    ],
    [],
    { id: 'STORE-001' }
  );

  expect(home.roomStatus.vacant).toBe(1);
  expect(home.roomStatus.occupied).toBe(1);
  expect(home.roomStatus.cleaning).toBe(1);
  expect(home.staffStatus.onDuty).toBe(1);
  expect(home.staffStatus.break).toBe(1);
  expect(home.staffStatus.offDuty).toBe(1);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/storeKpiHome.test.ts`

Expected: FAIL because room/staff status counts are not implemented yet.

- [ ] **Step 3: Write minimal implementation**

Extend helper:

```ts
import { getDefaultDutyStatus } from './dutyStatus';

const scopedRooms = rooms.filter((row: any) => !currentStore?.id || row.store_id === currentStore.id);
const scopedStaff = staff.filter((row: any) => !currentStore?.id || row.store_id === currentStore.id);

const roomStatus = {
  vacant: scopedRooms.filter((row: any) => row.status === 'VACANT').length,
  occupied: scopedRooms.filter((row: any) => row.status === 'OCCUPIED').length,
  cleaning: scopedRooms.filter((row: any) => row.status === 'CLEANING').length
};

const staffStatus = {
  onDuty: scopedStaff.filter((row: any) => getDefaultDutyStatus(row.dutyStatus) === 'ON_DUTY').length,
  break: scopedStaff.filter((row: any) => getDefaultDutyStatus(row.dutyStatus) === 'BREAK').length,
  offDuty: scopedStaff.filter((row: any) => getDefaultDutyStatus(row.dutyStatus) === 'OFF_DUTY').length
};
```

Return `roomStatus` and `staffStatus` instead of zeroes.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/storeKpiHome.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/storeKpiHome.ts src/lib/storeKpiHome.test.ts
git commit -m "feat: add room and staff status counts"
```

### Task 3: Alerts And Health State

**Files:**
- Modify: `src/lib/storeKpiHome.ts`
- Modify: `src/lib/storeKpiHome.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/storeKpiHome.test.ts`:

```ts
it('surfaces alerts for conflicts, unassigned appointments, and low stock', () => {
  const home = buildStoreKpiHome(
    [
      { id: 'A1', store_id: 'STORE-001', assignedStaffId: null },
      { id: 'A2', store_id: 'STORE-001', assignedStaffId: 'S1', conflicts: [{ id: 'X1' }] }
    ],
    [],
    [],
    [],
    [{ id: 'I1', store_id: 'STORE-001', stock: 2, alertLevel: 3 }],
    { id: 'STORE-001' }
  );

  expect(home.alerts.unassignedAppointments).toBe(1);
  expect(home.alerts.conflictedAppointments).toBe(1);
  expect(home.alerts.lowStockItems).toBe(1);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/storeKpiHome.test.ts`

Expected: FAIL because alerts are not yet computed.

- [ ] **Step 3: Write minimal implementation**

Compute alerts:

```ts
const scopedInventory = inventory.filter((row: any) => !currentStore?.id || row.store_id === currentStore.id);

const alerts = {
  conflictedAppointments: scopedAppointments.filter((row: any) => Array.isArray(row.conflicts) && row.conflicts.length > 0).length,
  unassignedAppointments: scopedAppointments.filter((row: any) => !row.assignedStaffId).length,
  lowStockItems: scopedInventory.filter((row: any) => Number(row.stock || 0) <= Number(row.alertLevel || 0)).length,
  noAvailableTherapistAppointments: scopedAppointments.filter((row: any) => row.assignedStaffId === null).length
};
```

Compute simple health:

```ts
const health = alerts.conflictedAppointments > 0 || alerts.noAvailableTherapistAppointments > 0
  ? '擁擠'
  : alerts.lowStockItems > 0 || alerts.unassignedAppointments > 0
    ? '注意'
    : '順暢';
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/storeKpiHome.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/storeKpiHome.ts src/lib/storeKpiHome.test.ts
git commit -m "feat: add store home alerts and health"
```

### Task 4: Render KPI Home In Dashboard

**Files:**
- Modify: `src/modules/Views.tsx`
- Test: `src/lib/storeKpiHome.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/storeKpiHome.test.ts`:

```ts
it('keeps other-store appointments out of current store alerts', () => {
  const home = buildStoreKpiHome(
    [{ id: 'A1', store_id: 'STORE-002', assignedStaffId: null }],
    [],
    [],
    [],
    [],
    { id: 'STORE-001' }
  );

  expect(home.alerts.unassignedAppointments).toBe(0);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/storeKpiHome.test.ts`

Expected: FAIL until current-store alert scoping is enforced correctly.

- [ ] **Step 3: Write minimal implementation**

In `src/modules/Views.tsx`, import helper:

```ts
import { buildStoreKpiHome } from '../lib/storeKpiHome';
```

Inside `AdminDashboardView`, compute:

```ts
const storeKpiHome = buildStoreKpiHome(appointments, orderHistory, rooms, staff, inventory, currentStore);
const canViewStoreKpiHome =
  currentUser?.role === 'Manager' || currentUser?.role === 'Admin' || currentUser?.role === 'Owner';
```

Render manager-only KPI cards above the scheduling board:

```tsx
{canViewStoreKpiHome ? (
  <div className="space-y-6">
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
      <div className="bg-white rounded-[2.5rem] p-6 border border-slate-100 shadow-sm">
        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">今日預約</div>
        <div className="text-3xl font-black text-slate-900 mt-3">{storeKpiHome.summary.todayAppointments}</div>
      </div>
    </div>
  </div>
) : null}
```

Also render:

- in-progress services
- completed orders
- today revenue
- health badge

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/storeKpiHome.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/lib/storeKpiHome.ts src/lib/storeKpiHome.test.ts
git commit -m "feat: render store kpi home"
```

### Task 5: Attention Cards And Quick Actions

**Files:**
- Modify: `src/modules/Views.tsx`
- Modify: `src/lib/storeKpiHome.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/storeKpiHome.test.ts`:

```ts
it('sets health to 注意 when only low stock exists without conflicts', () => {
  const home = buildStoreKpiHome(
    [],
    [],
    [],
    [],
    [{ id: 'I1', store_id: 'STORE-001', stock: 1, alertLevel: 3 }],
    { id: 'STORE-001' }
  );

  expect(home.health).toBe('注意');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/storeKpiHome.test.ts`

Expected: FAIL if health-state thresholds are not stable yet.

- [ ] **Step 3: Write minimal implementation**

In `src/modules/Views.tsx`, add “待關注事項” and quick actions:

```tsx
<div className="bg-white rounded-[2.5rem] p-6 border border-slate-100 shadow-sm space-y-4">
  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">待關注事項</div>
  <div className="grid grid-cols-2 gap-3">
    <div className="p-4 bg-amber-50 rounded-2xl">
      <div className="text-[9px] font-black text-amber-500 uppercase tracking-widest">衝突預約</div>
      <div className="text-2xl font-black text-slate-900 mt-2">{storeKpiHome.alerts.conflictedAppointments}</div>
    </div>
  </div>
</div>
```

Quick actions:

```tsx
<div className="flex flex-wrap gap-3">
  <button onClick={() => setView('DASHBOARD')} className="px-4 py-3 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest">排班板</button>
  <button onClick={() => setView('ROOM')} className="px-4 py-3 bg-white border border-slate-200 rounded-2xl font-black text-[10px] uppercase tracking-widest">房態</button>
  <button onClick={() => setView('INVENTORY')} className="px-4 py-3 bg-white border border-slate-200 rounded-2xl font-black text-[10px] uppercase tracking-widest">庫存</button>
  <button onClick={() => setView('REPORTS')} className="px-4 py-3 bg-white border border-slate-200 rounded-2xl font-black text-[10px] uppercase tracking-widest">報表</button>
</div>
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/storeKpiHome.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/lib/storeKpiHome.test.ts src/lib/storeKpiHome.ts
git commit -m "feat: add store home attention cards and quick actions"
```

### Task 6: Full Verification

**Files:**
- Modify: none expected
- Test: all relevant suites

- [ ] **Step 1: Run targeted tests**

Run: `npm test -- src/lib/storeKpiHome.test.ts src/lib/managerSchedulingBoard.test.ts src/lib/schedulingConflict.test.ts`

Expected: PASS

- [ ] **Step 2: Run full test suite**

Run: `npm test`

Expected: PASS

- [ ] **Step 3: Run type-check**

Run: `npm run lint`

Expected: PASS

- [ ] **Step 4: Run production build**

Run: `npm run build`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/storeKpiHome.ts src/lib/storeKpiHome.test.ts src/modules/Views.tsx
git commit -m "feat: add store kpi home dashboard"
```

## Self-Review

### Spec coverage

- Today operation summary: covered in Task 1.
- Room and staff status: covered in Task 2.
- Alerts and health state: covered in Task 3.
- KPI home rendering: covered in Task 4.
- Attention cards and quick actions: covered in Task 5.
- Verification and release readiness: covered in Task 6.

### Placeholder scan

- No `TODO`, `TBD`, or deferred implementation notes remain.
- Every task includes concrete code and exact commands.

### Type consistency

- Core helper remains `buildStoreKpiHome`.
- Output sections stay `summary`, `roomStatus`, `staffStatus`, `alerts`, and `health`.
- Health labels remain `順暢`, `注意`, `擁擠`.

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-05-02-store-kpi-home.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
