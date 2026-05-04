# Owner Business Home Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an owner-facing cross-store business home that summarizes total performance, store rankings, store risks, health state, and drill-down entry points.

**Architecture:** Reuse the existing single-store KPI helpers and store-scoped filters to derive a new cross-store business-home helper. Render the owner view as a high-level layer on `DASHBOARD` for `Owner / Admin`, while keeping the store-manager operational home and manager scheduling board below it for drill-down context.

**Tech Stack:** React, TypeScript, Vitest, `PosContext`, existing store-scoped KPI and scheduling helpers

---

## File Map

- Create: `src/lib/ownerBusinessHome.ts`
  Responsibility: derive multi-store totals, rankings, risks, and health state.
- Create: `src/lib/ownerBusinessHome.test.ts`
  Responsibility: TDD coverage for owner home calculations.
- Modify: `src/modules/Views.tsx`
  Responsibility: render owner business home cards on `DASHBOARD`.
- Modify: `src/lib/storeKpiHome.ts`
  Responsibility: no major change expected, only if output normalization improves reuse.
- Modify: `src/context/PosContext.tsx`
  Responsibility: no state change expected.

## Notes Before Implementation

- Follow `docs/superpowers/specs/2026-05-02-owner-business-home-design.md`.
- Scope is cross-store, but drill-down links should still route into current single-store workflows.
- Show owner home only to `Owner` and `Admin`.
- First iteration is overview-oriented, not trend-oriented.
- Do not add heavy charting in this iteration.

### Task 1: Owner Business Helper Skeleton

**Files:**
- Create: `src/lib/ownerBusinessHome.ts`
- Test: `src/lib/ownerBusinessHome.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { buildOwnerBusinessHome } from './ownerBusinessHome';

describe('ownerBusinessHome', () => {
  it('builds cross-store summary totals', () => {
    const home = buildOwnerBusinessHome(
      [
        { id: 'STORE-001', name: 'KL' },
        { id: 'STORE-002', name: 'PJ' }
      ],
      [
        { id: 'A1', store_id: 'STORE-001' },
        { id: 'A2', store_id: 'STORE-002' }
      ],
      [
        { id: 'O1', store_id: 'STORE-001', status: 'completed', grandTotal: 100 },
        { id: 'O2', store_id: 'STORE-002', status: 'completed', grandTotal: 200 },
        { id: 'O3', store_id: 'STORE-001', status: 'in_progress', grandTotal: 50 }
      ],
      [],
      [],
      []
    );

    expect(home.summary.totalRevenue).toBe(300);
    expect(home.summary.totalAppointments).toBe(2);
    expect(home.summary.completedOrders).toBe(2);
    expect(home.summary.inProgressServices).toBe(1);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/ownerBusinessHome.test.ts`

Expected: FAIL with `Cannot find module './ownerBusinessHome'`

- [ ] **Step 3: Write minimal implementation**

```ts
export function buildOwnerBusinessHome(
  stores: any[],
  appointments: any[],
  orderHistory: any[],
  rooms: any[],
  staff: any[],
  inventory: any[]
) {
  void rooms;
  void staff;
  void inventory;

  return {
    summary: {
      totalRevenue: orderHistory
        .filter((row: any) => row.status === 'completed')
        .reduce((sum: number, row: any) => sum + Number(row.grandTotal || row.total || 0), 0),
      totalAppointments: appointments.length,
      completedOrders: orderHistory.filter((row: any) => row.status === 'completed').length,
      inProgressServices: orderHistory.filter((row: any) => row.status === 'in_progress').length
    },
    storeRankings: stores.map((store: any) => ({ storeId: store.id, storeName: store.name, revenue: 0 })),
    storeRisks: [],
    storeHealth: []
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/ownerBusinessHome.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/ownerBusinessHome.ts src/lib/ownerBusinessHome.test.ts
git commit -m "feat: add owner business home helper"
```

### Task 2: Store Rankings

**Files:**
- Modify: `src/lib/ownerBusinessHome.ts`
- Modify: `src/lib/ownerBusinessHome.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/ownerBusinessHome.test.ts`:

```ts
it('ranks stores by completed revenue', () => {
  const home = buildOwnerBusinessHome(
    [
      { id: 'STORE-001', name: 'KL' },
      { id: 'STORE-002', name: 'PJ' }
    ],
    [],
    [
      { id: 'O1', store_id: 'STORE-001', status: 'completed', grandTotal: 100 },
      { id: 'O2', store_id: 'STORE-002', status: 'completed', grandTotal: 250 }
    ],
    [],
    [],
    []
  );

  expect(home.storeRankings.map((row: any) => row.storeId)).toEqual(['STORE-002', 'STORE-001']);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/ownerBusinessHome.test.ts`

Expected: FAIL because rankings are not sorted by revenue yet.

- [ ] **Step 3: Write minimal implementation**

Build rankings:

```ts
const storeRankings = stores
  .map((store: any) => {
    const storeOrders = orderHistory.filter((row: any) => row.store_id === store.id && row.status === 'completed');
    return {
      storeId: store.id,
      storeName: store.name,
      revenue: storeOrders.reduce((sum: number, row: any) => sum + Number(row.grandTotal || row.total || 0), 0),
      completedOrders: storeOrders.length,
      appointments: appointments.filter((row: any) => row.store_id === store.id).length
    };
  })
  .sort((left: any, right: any) => right.revenue - left.revenue);
```

Return `storeRankings`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/ownerBusinessHome.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/ownerBusinessHome.ts src/lib/ownerBusinessHome.test.ts
git commit -m "feat: add owner store rankings"
```

### Task 3: Store Risks And Health

**Files:**
- Modify: `src/lib/ownerBusinessHome.ts`
- Modify: `src/lib/ownerBusinessHome.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/ownerBusinessHome.test.ts`:

```ts
it('aggregates store risks and health state', () => {
  const home = buildOwnerBusinessHome(
    [{ id: 'STORE-001', name: 'KL' }],
    [
      { id: 'A1', store_id: 'STORE-001', assignedStaffId: null },
      { id: 'A2', store_id: 'STORE-001', assignedStaffId: 'S1', conflicts: [{ id: 'C1' }] }
    ],
    [],
    [{ id: 'R1', store_id: 'STORE-001', status: 'VACANT' }],
    [],
    [{ id: 'I1', store_id: 'STORE-001', stock: 1, alertLevel: 3 }]
  );

  expect(home.storeRisks[0].unassignedAppointments).toBe(1);
  expect(home.storeRisks[0].conflictedAppointments).toBe(1);
  expect(home.storeRisks[0].lowStockItems).toBe(1);
  expect(home.storeHealth[0].health).toBe('擁擠');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/ownerBusinessHome.test.ts`

Expected: FAIL because risks and health are not implemented yet.

- [ ] **Step 3: Write minimal implementation**

Build per-store risks:

```ts
const storeRisks = stores.map((store: any) => {
  const storeAppointments = appointments.filter((row: any) => row.store_id === store.id);
  const storeRooms = rooms.filter((row: any) => row.store_id === store.id);
  const storeInventory = inventory.filter((row: any) => row.store_id === store.id);

  return {
    storeId: store.id,
    storeName: store.name,
    conflictedAppointments: storeAppointments.filter((row: any) => Array.isArray(row.conflicts) && row.conflicts.length > 0).length,
    unassignedAppointments: storeAppointments.filter((row: any) => !row.assignedStaffId).length,
    lowStockItems: storeInventory.filter((row: any) => Number(row.stock || 0) <= Number(row.alertLevel || 0)).length,
    lowVacancy: storeRooms.filter((row: any) => row.status === 'VACANT').length === 0
  };
});

const storeHealth = storeRisks.map((risk: any) => ({
  storeId: risk.storeId,
  storeName: risk.storeName,
  health:
    risk.conflictedAppointments > 0 || risk.unassignedAppointments > 0
      ? '擁擠'
      : risk.lowStockItems > 0 || risk.lowVacancy
        ? '注意'
        : '順暢'
}));
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/ownerBusinessHome.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/ownerBusinessHome.ts src/lib/ownerBusinessHome.test.ts
git commit -m "feat: add owner store risks and health"
```

### Task 4: Render Owner Home In Dashboard

**Files:**
- Modify: `src/modules/Views.tsx`
- Modify: `src/lib/ownerBusinessHome.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/ownerBusinessHome.test.ts`:

```ts
it('keeps stores with no orders in rankings and risk output', () => {
  const home = buildOwnerBusinessHome(
    [{ id: 'STORE-001', name: 'KL' }, { id: 'STORE-002', name: 'PJ' }],
    [],
    [],
    [],
    [],
    []
  );

  expect(home.storeRankings).toHaveLength(2);
  expect(home.storeHealth).toHaveLength(2);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/ownerBusinessHome.test.ts`

Expected: FAIL until empty-store handling is stable.

- [ ] **Step 3: Write minimal implementation**

In `src/modules/Views.tsx`, import helper:

```ts
import { buildOwnerBusinessHome } from '../lib/ownerBusinessHome';
```

Inside `AdminDashboardView`, compute:

```ts
const ownerBusinessHome = buildOwnerBusinessHome(stores || [], appointments, orderHistory, rooms, staff, inventory);
const canViewOwnerBusinessHome = currentUser?.role === 'Owner' || currentUser?.role === 'Admin';
```

Render owner-only block above store KPI home:

```tsx
{canViewOwnerBusinessHome ? (
  <div className="space-y-6">
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
      <div className="bg-white rounded-[2.5rem] p-6 border border-slate-100 shadow-sm">
        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">總營收</div>
        <div className="text-3xl font-black text-slate-900 mt-3">{formatCurrency(ownerBusinessHome.summary.totalRevenue)}</div>
      </div>
    </div>
  </div>
) : null}
```

Also render:

- total completed orders
- total appointments
- total in-progress services
- store ranking list

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/ownerBusinessHome.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/lib/ownerBusinessHome.ts src/lib/ownerBusinessHome.test.ts
git commit -m "feat: render owner business home"
```

### Task 5: Risk Cards And Drill-Down Actions

**Files:**
- Modify: `src/modules/Views.tsx`
- Modify: `src/lib/ownerBusinessHome.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/ownerBusinessHome.test.ts`:

```ts
it('marks store health as 注意 when only low vacancy exists', () => {
  const home = buildOwnerBusinessHome(
    [{ id: 'STORE-001', name: 'KL' }],
    [],
    [],
    [
      { id: 'R1', store_id: 'STORE-001', status: 'OCCUPIED' }
    ],
    [],
    []
  );

  expect(home.storeHealth[0].health).toBe('注意');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/ownerBusinessHome.test.ts`

Expected: FAIL if low-vacancy health rule is not stable yet.

- [ ] **Step 3: Write minimal implementation**

In `src/modules/Views.tsx`, add store risk cards and drill-down actions:

```tsx
<div className="bg-white rounded-[2.5rem] p-6 border border-slate-100 shadow-sm space-y-4">
  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">分店營運風險</div>
  {ownerBusinessHome.storeRisks.map((risk: any) => (
    <div key={risk.storeId} className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between">
      <div>
        <div className="text-sm font-black text-slate-900">{risk.storeName}</div>
        <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">
          衝突 {risk.conflictedAppointments} · 未分配 {risk.unassignedAppointments} · 低庫存 {risk.lowStockItems}
        </div>
      </div>
      <button
        onClick={() => setCurrentStore(stores.find((store: any) => store.id === risk.storeId) || null)}
        className="px-4 py-3 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest"
      >
        查看分店
      </button>
    </div>
  ))}
</div>
```

Also render health badges from `ownerBusinessHome.storeHealth`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/ownerBusinessHome.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/lib/ownerBusinessHome.ts src/lib/ownerBusinessHome.test.ts
git commit -m "feat: add owner risk cards and drill-down actions"
```

### Task 6: Full Verification

**Files:**
- Modify: none expected
- Test: all relevant suites

- [ ] **Step 1: Run targeted tests**

Run: `npm test -- src/lib/ownerBusinessHome.test.ts src/lib/storeKpiHome.test.ts src/lib/managerSchedulingBoard.test.ts`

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
git add src/lib/ownerBusinessHome.ts src/lib/ownerBusinessHome.test.ts src/modules/Views.tsx
git commit -m "feat: add owner business home dashboard"
```

## Self-Review

### Spec coverage

- Cross-store summary totals: covered in Task 1.
- Store rankings: covered in Task 2.
- Store risks and health: covered in Task 3.
- Owner dashboard rendering: covered in Task 4.
- Drill-down and risk cards: covered in Task 5.
- Verification and release readiness: covered in Task 6.

### Placeholder scan

- No `TODO`, `TBD`, or vague deferred implementation notes remain.
- Every task includes concrete code and exact commands.

### Type consistency

- Core helper remains `buildOwnerBusinessHome`.
- Output sections stay `summary`, `storeRankings`, `storeRisks`, and `storeHealth`.
- Health labels remain `順暢`, `注意`, `擁擠`.

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-05-02-owner-business-home.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
