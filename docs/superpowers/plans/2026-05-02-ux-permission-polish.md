# UX / Permission Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Polish the existing product into a delivery-ready experience by tightening role visibility, shortcut consistency, empty states, action feedback, and current-store behavior.

**Architecture:** Avoid new modules and focus on targeted page-level corrections across the existing dashboard, room, inventory, appointment, staff, and report flows. Add small helper utilities for shared messages and role checks where reuse reduces drift, then run cross-page verification to ensure store switching and role-based views stay consistent.

**Tech Stack:** React, TypeScript, Vitest, `PosContext`, existing dashboard/room/inventory/appointment/report pages

---

## File Map

- Create: `src/lib/uiCopy.ts`
  Responsibility: shared empty-state and feedback copy helpers/constants.
- Create: `src/lib/uiCopy.test.ts`
  Responsibility: TDD coverage for shared copy selection.
- Modify: `src/modules/Views.tsx`
  Responsibility: unify dashboard shortcuts, empty states, and role-gated sections.
- Modify: `src/pages/RoomPage.tsx`
  Responsibility: align room empty states and dispatch feedback with shared copy.
- Modify: `src/context/PosContext.tsx`
  Responsibility: no large state change expected; only if helper exposure is needed.
- Modify: `src/App.tsx`
  Responsibility: tighten role-visible navigation if needed.

## Notes Before Implementation

- Follow `docs/superpowers/specs/2026-05-02-ux-permission-polish-design.md`.
- Do not add new data models.
- Prefer shared constants/helpers over repeating strings when it improves consistency.
- This pass should not alter core business logic unless needed for consistent role/store behavior.

### Task 1: Shared Copy Helper

**Files:**
- Create: `src/lib/uiCopy.ts`
- Test: `src/lib/uiCopy.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { getEmptyStateCopy } from './uiCopy';

describe('uiCopy', () => {
  it('returns consistent empty-state copy keys', () => {
    expect(getEmptyStateCopy('no_recent_movements')).toBe('目前沒有最近異動。');
    expect(getEmptyStateCopy('no_waiting_orders')).toBe('目前沒有候位中的訂單。');
    expect(getEmptyStateCopy('no_available_rooms')).toBe('目前無可用房間。');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/uiCopy.test.ts`

Expected: FAIL with `Cannot find module './uiCopy'`

- [ ] **Step 3: Write minimal implementation**

```ts
const EMPTY_STATE_COPY: Record<string, string> = {
  no_recent_movements: '目前沒有最近異動。',
  no_waiting_orders: '目前沒有候位中的訂單。',
  no_available_rooms: '目前無可用房間。',
  no_pending_appointments: '目前沒有待處理預約。',
  no_available_staff: '目前沒有可用技師。'
};

export function getEmptyStateCopy(key: keyof typeof EMPTY_STATE_COPY) {
  return EMPTY_STATE_COPY[key];
}

export function getActionErrorCopy(code: 'NEGATIVE_STOCK' | 'LOSS_NOTE_REQUIRED' | 'THERAPIST_CONFLICT') {
  if (code === 'NEGATIVE_STOCK') return '庫存不足，不能扣成負數。';
  if (code === 'LOSS_NOTE_REQUIRED') return '損耗必須填寫原因。';
  return '指定技師在此時段已有安排，請先改派其他技師。';
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/uiCopy.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/uiCopy.ts src/lib/uiCopy.test.ts
git commit -m "feat: add shared ui copy helper"
```

### Task 2: Dashboard Shortcut And Role Consistency

**Files:**
- Modify: `src/modules/Views.tsx`
- Modify: `src/lib/uiCopy.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/uiCopy.test.ts`:

```ts
it('keeps empty-state copy available for pending appointments and staff shortages', () => {
  expect(getEmptyStateCopy('no_pending_appointments')).toBe('目前沒有待處理預約。');
  expect(getEmptyStateCopy('no_available_staff')).toBe('目前沒有可用技師。');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/uiCopy.test.ts`

Expected: FAIL until helper copy surface is complete.

- [ ] **Step 3: Write minimal implementation**

In `src/modules/Views.tsx`, unify quick action labels across owner/store/manager sections:

```tsx
const dashboardQuickActions = [
  { id: 'DASHBOARD', label: '首頁' },
  { id: 'ROOM', label: '房態' },
  { id: 'INVENTORY', label: '庫存' },
  { id: 'REPORTS', label: '報表' }
];
```

Use the same labels for owner/store KPI quick actions and manager board shortcuts.  
Also tighten role gates:

```ts
const canViewOwnerBusinessHome = currentUser?.role === 'Owner' || currentUser?.role === 'Admin';
const canViewStoreKpiHome = currentUser?.role === 'Manager' || currentUser?.role === 'Admin' || currentUser?.role === 'Owner';
const canViewManagerBoard = currentUser?.role === 'Manager' || currentUser?.role === 'Admin' || currentUser?.role === 'Owner';
```

Ensure lower roles do not render owner/store manager cards.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/uiCopy.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/lib/uiCopy.test.ts src/lib/uiCopy.ts
git commit -m "feat: align dashboard shortcuts and role visibility"
```

### Task 3: Empty States And Action Feedback

**Files:**
- Modify: `src/modules/Views.tsx`
- Modify: `src/pages/RoomPage.tsx`
- Modify: `src/lib/uiCopy.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/uiCopy.test.ts`:

```ts
import { getActionErrorCopy } from './uiCopy';

it('returns consistent action error copy', () => {
  expect(getActionErrorCopy('NEGATIVE_STOCK')).toBe('庫存不足，不能扣成負數。');
  expect(getActionErrorCopy('LOSS_NOTE_REQUIRED')).toBe('損耗必須填寫原因。');
  expect(getActionErrorCopy('THERAPIST_CONFLICT')).toBe('指定技師在此時段已有安排，請先改派其他技師。');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/uiCopy.test.ts`

Expected: FAIL until action-feedback helper surface is complete.

- [ ] **Step 3: Write minimal implementation**

Replace repeated literals in `src/modules/Views.tsx` and `src/pages/RoomPage.tsx` with helper calls:

```ts
alert(getActionErrorCopy('NEGATIVE_STOCK'));
alert(getActionErrorCopy('LOSS_NOTE_REQUIRED'));
alert(getActionErrorCopy('THERAPIST_CONFLICT'));
```

Use shared empty-state copy:

```tsx
<div className="text-xs text-slate-400">{getEmptyStateCopy('no_recent_movements')}</div>
<div className="text-xs text-slate-400">{getEmptyStateCopy('no_waiting_orders')}</div>
<div className="text-[9px] font-black text-slate-300 uppercase tracking-widest">{getEmptyStateCopy('no_available_rooms')}</div>
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/uiCopy.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/pages/RoomPage.tsx src/lib/uiCopy.ts src/lib/uiCopy.test.ts
git commit -m "feat: unify empty states and action feedback copy"
```

### Task 4: Current-Store Consistency Pass

**Files:**
- Modify: `src/modules/Views.tsx`
- Modify: `src/App.tsx`
- Modify: `src/lib/uiCopy.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/uiCopy.test.ts`:

```ts
it('keeps known empty-state keys stable for room and inventory flows', () => {
  expect(getEmptyStateCopy('no_recent_movements')).toContain('最近異動');
  expect(getEmptyStateCopy('no_available_rooms')).toContain('可用房間');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/uiCopy.test.ts`

Expected: FAIL if helper contract still shifts during polish.

- [ ] **Step 3: Write minimal implementation**

Review and fix current-store drill-down/shortcut paths in `src/modules/Views.tsx` and `src/App.tsx`:

- owner drill-down must set `currentStore` before moving into store pages
- manager/store quick actions must not unexpectedly reset to unrelated views
- scheduling default entry must still honor selected store

Example pattern:

```ts
const drillIntoStore = (storeId: string, nextView?: any) => {
  const targetStore = (stores || []).find((store: any) => store.id === storeId) || null;
  if (targetStore) setCurrentStore(targetStore);
  if (nextView) setView(nextView);
};
```

Also ensure store-scoped empty states appear only after current-store filters are applied.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/uiCopy.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/App.tsx src/lib/uiCopy.ts src/lib/uiCopy.test.ts
git commit -m "feat: tighten current store shortcut consistency"
```

### Task 5: Delivery-Ready Surface Polish

**Files:**
- Modify: `src/modules/Views.tsx`
- Modify: `src/pages/RoomPage.tsx`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/uiCopy.test.ts`:

```ts
it('exposes stable copy for no available staff state', () => {
  expect(getEmptyStateCopy('no_available_staff')).toBe('目前沒有可用技師。');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/uiCopy.test.ts`

Expected: FAIL if helper surface is still inconsistent.

- [ ] **Step 3: Write minimal implementation**

Do a final visible-surface pass:

- align section headings capitalization and wording
- align empty-state text sizes/classes where obviously inconsistent
- keep alert/error wording aligned with shared helper
- ensure owner/store/manager panels do not visually compete too much on `DASHBOARD`

This task should be implemented by small focused edits only, not large restructuring.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/uiCopy.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/pages/RoomPage.tsx src/lib/uiCopy.ts src/lib/uiCopy.test.ts
git commit -m "feat: polish dashboard and room delivery surfaces"
```

### Task 6: Full Verification

**Files:**
- Modify: none expected
- Test: all relevant suites

- [ ] **Step 1: Run targeted tests**

Run: `npm test -- src/lib/uiCopy.test.ts src/lib/ownerBusinessHome.test.ts src/lib/storeKpiHome.test.ts src/lib/roomMonitoring.test.ts`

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
git add src/lib/uiCopy.ts src/lib/uiCopy.test.ts src/modules/Views.tsx src/pages/RoomPage.tsx src/App.tsx
git commit -m "feat: polish ux and permission boundaries"
```

## Self-Review

### Spec coverage

- Role visibility tightening: covered in Task 2.
- Shortcut consistency: covered in Tasks 2 and 4.
- Empty-state and feedback consistency: covered in Task 3.
- Current-store behavior pass: covered in Task 4.
- Final delivery-surface polish: covered in Task 5.
- Verification and release readiness: covered in Task 6.

### Placeholder scan

- No `TODO`, `TBD`, or vague deferred implementation notes remain.
- Every task includes concrete code and exact commands.

### Type consistency

- Shared helper remains `getEmptyStateCopy` / `getActionErrorCopy`.
- Owner/store/manager role gates remain explicit and stable.
- Current-store drill-down continues to use `setCurrentStore` before `setView`.

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-05-02-ux-permission-polish.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
