# Manager Scheduling Board Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a manager-facing store scheduling board that surfaces daily staffing overview, unresolved appointments, therapist workload, and quick reassignment actions.

**Architecture:** Reuse the existing scheduling core (`dutyStatus`, `scheduleSummary`, `schedulingConflict`) and derive a focused manager board view model from current store data. Render the board inside `DASHBOARD` for `Manager / Admin / Owner` only, with quick reassignment updating existing appointment assignment fields rather than introducing a new backend flow.

**Tech Stack:** React, TypeScript, Vitest, `PosContext`, existing store-scoped appointment/order/staff state

---

## File Map

- Create: `src/lib/managerSchedulingBoard.ts`
  Responsibility: derive board sections from current store state.
- Create: `src/lib/managerSchedulingBoard.test.ts`
  Responsibility: test unresolved appointments, workload rows, and store scoping.
- Modify: `src/modules/Views.tsx`
  Responsibility: render manager scheduling board in `AdminDashboardView`.
- Modify: `src/lib/schedulingConflict.ts`
  Responsibility: reuse replacement recommendation helpers if minor export cleanup is needed.
- Modify: `src/lib/scheduleSummary.ts`
  Responsibility: reuse summary output if needed by the board helper.

## Notes Before Implementation

- Follow `docs/superpowers/specs/2026-05-02-manager-scheduling-board-design.md`.
- Keep the board current-store only.
- Show the board only to `Manager`, `Admin`, and `Owner`.
- First iteration is operational, not calendar-based.
- Reassignment must update the existing appointment assignment fields directly.

### Task 1: Board Helper For Staffing Overview

**Files:**
- Create: `src/lib/managerSchedulingBoard.ts`
- Test: `src/lib/managerSchedulingBoard.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { buildManagerSchedulingBoard } from './managerSchedulingBoard';

describe('managerSchedulingBoard', () => {
  it('builds staffing overview counts for current store', () => {
    const board = buildManagerSchedulingBoard(
      [{ id: 'S1', name: 'Amy', store_id: 'STORE-001', dutyStatus: 'ON_DUTY' },
       { id: 'S2', name: 'Ben', store_id: 'STORE-001', dutyStatus: 'BREAK' },
       { id: 'S3', name: 'Cara', store_id: 'STORE-002', dutyStatus: 'OFF_DUTY' }],
      [],
      [],
      [],
      { id: 'STORE-001' }
    );

    expect(board.overview.onDutyCount).toBe(1);
    expect(board.overview.breakCount).toBe(1);
    expect(board.overview.offDutyCount).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/managerSchedulingBoard.test.ts`

Expected: FAIL with `Cannot find module './managerSchedulingBoard'`

- [ ] **Step 3: Write minimal implementation**

```ts
import { buildStoreDailyScheduleSummary } from './scheduleSummary';
import { getDefaultDutyStatus } from './dutyStatus';

export function buildManagerSchedulingBoard(
  staff: any[],
  appointments: any[],
  orders: any[],
  rooms: any[],
  currentStore: { id?: string } | null | undefined
) {
  const storeStaff = staff.filter((member: any) => !currentStore?.id || member.store_id === currentStore.id);
  const summary = buildStoreDailyScheduleSummary(storeStaff, appointments, orders, rooms, currentStore);

  return {
    overview: {
      onDutyCount: storeStaff.filter((member: any) => getDefaultDutyStatus(member.dutyStatus) === 'ON_DUTY').length,
      breakCount: storeStaff.filter((member: any) => getDefaultDutyStatus(member.dutyStatus) === 'BREAK').length,
      offDutyCount: storeStaff.filter((member: any) => getDefaultDutyStatus(member.dutyStatus) === 'OFF_DUTY').length,
      scheduledCount: summary.filter((row: any) => row.appointmentCount > 0 || row.inProgressCount > 0).length
    },
    unresolvedAppointments: [],
    workloadRows: summary
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/managerSchedulingBoard.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/managerSchedulingBoard.ts src/lib/managerSchedulingBoard.test.ts
git commit -m "feat: add manager scheduling board helper"
```

### Task 2: Unresolved Appointment Derivation

**Files:**
- Modify: `src/lib/managerSchedulingBoard.ts`
- Modify: `src/lib/managerSchedulingBoard.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/managerSchedulingBoard.test.ts`:

```ts
it('lists unresolved appointments when therapist is missing or conflicted', () => {
  const board = buildManagerSchedulingBoard(
    [{ id: 'S1', name: 'Amy', store_id: 'STORE-001', dutyStatus: 'ON_DUTY' }],
    [
      { id: 'A1', name: 'Alice', date: '2026-05-02', time: '10:00', store_id: 'STORE-001', assignedStaffId: null },
      { id: 'A2', name: 'Bella', date: '2026-05-02', time: '10:30', store_id: 'STORE-001', assignedStaffId: 'S1', assignedStaffName: 'Amy' }
    ],
    [
      { id: 'O1', timestamp: '2026-05-02T10:15:00.000Z', store_id: 'STORE-001', status: 'in_progress', assignedStaff: [{ staffId: 'S1' }] }
    ],
    [],
    { id: 'STORE-001' }
  );

  expect(board.unresolvedAppointments.map((row: any) => row.id)).toEqual(['A1', 'A2']);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/managerSchedulingBoard.test.ts`

Expected: FAIL because unresolved appointment logic does not exist yet.

- [ ] **Step 3: Write minimal implementation**

Extend `src/lib/managerSchedulingBoard.ts`:

```ts
import { findAppointmentConflicts, findReplacementTherapists } from './schedulingConflict';

const storeAppointments = appointments.filter((appointment: any) => !currentStore?.id || appointment.store_id === currentStore.id);
const unresolvedAppointments = storeAppointments
  .map((appointment: any) => {
    const conflicts = appointment.assignedStaffId
      ? findAppointmentConflicts(appointment, storeAppointments, orders)
      : [];
    const replacements = conflicts.length > 0 || !appointment.assignedStaffId
      ? findReplacementTherapists(appointment, storeStaff, storeAppointments, orders)
      : [];

    return {
      ...appointment,
      conflicts,
      replacements
    };
  })
  .filter((appointment: any) => !appointment.assignedStaffId || appointment.conflicts.length > 0);
```

Return:

```ts
return {
  overview: ...,
  unresolvedAppointments,
  workloadRows: summary
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/managerSchedulingBoard.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/managerSchedulingBoard.ts src/lib/managerSchedulingBoard.test.ts
git commit -m "feat: derive unresolved appointments for manager board"
```

### Task 3: Workload Row Readiness

**Files:**
- Modify: `src/lib/managerSchedulingBoard.ts`
- Modify: `src/lib/managerSchedulingBoard.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/managerSchedulingBoard.test.ts`:

```ts
it('marks therapist as available for next assignment when on duty and not overloaded', () => {
  const board = buildManagerSchedulingBoard(
    [{ id: 'S1', name: 'Amy', store_id: 'STORE-001', dutyStatus: 'ON_DUTY' }],
    [],
    [],
    [],
    { id: 'STORE-001' }
  );

  expect(board.workloadRows[0].canTakeNextBooking).toBe(true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/managerSchedulingBoard.test.ts`

Expected: FAIL because readiness flag is missing.

- [ ] **Step 3: Write minimal implementation**

Map workload rows before returning:

```ts
const workloadRows = summary.map((row: any) => ({
  ...row,
  canTakeNextBooking: row.dutyStatus !== 'OFF_DUTY' && row.inProgressCount === 0
}));
```

Return `workloadRows` instead of raw `summary`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/managerSchedulingBoard.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/managerSchedulingBoard.ts src/lib/managerSchedulingBoard.test.ts
git commit -m "feat: add workload readiness to manager board"
```

### Task 4: Render Manager Board In Dashboard

**Files:**
- Modify: `src/modules/Views.tsx`
- Test: `src/lib/managerSchedulingBoard.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/managerSchedulingBoard.test.ts`:

```ts
it('does not include other-store unresolved appointments', () => {
  const board = buildManagerSchedulingBoard(
    [{ id: 'S1', name: 'Amy', store_id: 'STORE-001', dutyStatus: 'ON_DUTY' }],
    [
      { id: 'A1', name: 'Alice', date: '2026-05-02', time: '10:00', store_id: 'STORE-001', assignedStaffId: null },
      { id: 'A2', name: 'Bella', date: '2026-05-02', time: '11:00', store_id: 'STORE-002', assignedStaffId: null }
    ],
    [],
    [],
    { id: 'STORE-001' }
  );

  expect(board.unresolvedAppointments.map((row: any) => row.id)).toEqual(['A1']);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/managerSchedulingBoard.test.ts`

Expected: FAIL until store scoping is fully enforced in the helper pipeline.

- [ ] **Step 3: Write minimal implementation**

In `src/modules/Views.tsx`, import the helper:

```ts
import { buildManagerSchedulingBoard } from '../lib/managerSchedulingBoard';
```

Inside `AdminDashboardView`, compute:

```ts
const managerBoard = buildManagerSchedulingBoard(staff, appointments, orderHistory, rooms, currentStore);
```

Render manager-only sections:

```tsx
{(currentUser?.role === 'Manager' || currentUser?.role === 'Admin' || currentUser?.role === 'Owner') && (
  <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
    <div className="bg-white rounded-[2.5rem] p-6 border border-slate-100 shadow-sm space-y-4">
      <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">今日值班總覽</div>
      <div className="grid grid-cols-2 gap-3">
        <div className="p-4 bg-slate-50 rounded-2xl">
          <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">ON DUTY</div>
          <div className="text-2xl font-black text-slate-900 mt-2">{managerBoard.overview.onDutyCount}</div>
        </div>
        <div className="p-4 bg-slate-50 rounded-2xl">
          <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">BREAK</div>
          <div className="text-2xl font-black text-slate-900 mt-2">{managerBoard.overview.breakCount}</div>
        </div>
      </div>
    </div>
  </div>
)}
```

Also render:

- unresolved appointment list
- workload rows

with data from `managerBoard`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/managerSchedulingBoard.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/lib/managerSchedulingBoard.ts src/lib/managerSchedulingBoard.test.ts
git commit -m "feat: render manager scheduling board"
```

### Task 5: Quick Reassignment Actions

**Files:**
- Modify: `src/modules/Views.tsx`
- Modify: `src/lib/managerSchedulingBoard.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/managerSchedulingBoard.test.ts`:

```ts
it('offers replacement therapists for unresolved appointments', () => {
  const board = buildManagerSchedulingBoard(
    [
      { id: 'S1', name: 'Amy', store_id: 'STORE-001', dutyStatus: 'ON_DUTY' },
      { id: 'S2', name: 'Bella', store_id: 'STORE-001', dutyStatus: 'BREAK' }
    ],
    [{ id: 'A1', name: 'Alice', date: '2026-05-02', time: '10:00', store_id: 'STORE-001', assignedStaffId: null }],
    [],
    [],
    { id: 'STORE-001' }
  );

  expect(board.unresolvedAppointments[0].replacements.map((row: any) => row.id)).toEqual(['S1', 'S2']);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/managerSchedulingBoard.test.ts`

Expected: FAIL until quick reassignment candidates are reliably returned.

- [ ] **Step 3: Write minimal implementation**

In `src/modules/Views.tsx`, render quick reassignment buttons inside unresolved appointment items:

```tsx
{appointment.replacements?.slice(0, 3).map((member: any) => (
  <button
    key={member.id}
    onClick={() => {
      setAppointments((prev: any[]) =>
        prev.map((row: any) =>
          row.id === appointment.id
            ? {
                ...row,
                assignedStaffId: member.id,
                assignedStaffName: member.name
              }
            : row
        )
      );
    }}
    className="px-3 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-[9px] font-black uppercase tracking-widest"
  >
    改派 {member.name} {member.dutyStatus === 'BREAK' ? '(BREAK)' : ''}
  </button>
))}
```

If no replacement exists, render:

```tsx
<div className="text-[9px] font-black text-slate-300 uppercase tracking-widest">無可用技師</div>
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/managerSchedulingBoard.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/lib/managerSchedulingBoard.test.ts src/lib/managerSchedulingBoard.ts
git commit -m "feat: add quick reassignment actions"
```

### Task 6: Full Verification

**Files:**
- Modify: none expected
- Test: all relevant suites

- [ ] **Step 1: Run targeted tests**

Run: `npm test -- src/lib/managerSchedulingBoard.test.ts src/lib/schedulingConflict.test.ts src/lib/dutyStatus.test.ts src/lib/scheduleSummary.test.ts`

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
git add src/lib/managerSchedulingBoard.ts src/lib/managerSchedulingBoard.test.ts src/modules/Views.tsx
git commit -m "feat: add manager scheduling board"
```

## Self-Review

### Spec coverage

- Staffing overview counts: covered in Task 1.
- Unresolved appointment list: covered in Task 2.
- Therapist workload and readiness: covered in Task 3.
- Dashboard operational board rendering: covered in Task 4.
- Quick reassignment: covered in Task 5.
- Verification and release readiness: covered in Task 6.

### Placeholder scan

- No `TODO`, `TBD`, or vague “implement later” placeholders remain.
- Every task includes concrete code and exact commands.

### Type consistency

- Core helper remains `buildManagerSchedulingBoard`.
- Board sections stay `overview`, `unresolvedAppointments`, and `workloadRows`.
- Replacement actions continue to write `assignedStaffId` and `assignedStaffName`.

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-05-02-manager-scheduling-board.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
