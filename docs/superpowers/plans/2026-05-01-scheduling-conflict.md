# Scheduling Conflict Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build store-scoped appointment conflict detection with replacement therapist recommendations inside the existing appointment workflow.

**Architecture:** Add focused scheduling conflict helpers for time overlap detection, staff availability checks, and replacement recommendations, then connect them into `AppointmentView` so conflict feedback is immediate when assigning a therapist. Reuse existing multi-store, duty-status, and scheduling-core primitives instead of introducing a new backend model.

**Tech Stack:** React, TypeScript, Vitest, local state in `PosContext`, existing helpers in `dutyStatus`, `storeScope`, and `appointmentMappers`

---

## File Map

- Create: `src/lib/schedulingConflict.ts`
  Responsibility: time overlap detection, conflict lookup, replacement therapist selection.
- Create: `src/lib/schedulingConflict.test.ts`
  Responsibility: TDD coverage for store scope, overlap rules, and replacements.
- Modify: `src/modules/Views.tsx`
  Responsibility: integrate conflict evaluation and replacement UI into `AppointmentView`.
- Modify: `src/lib/dutyStatus.ts`
  Responsibility: reuse or extend assignment eligibility checks only if needed.
- Modify: `src/lib/scheduleSummary.ts`
  Responsibility: no major change expected, only if helper reuse becomes necessary.

## Notes Before Implementation

- Follow `docs/superpowers/specs/2026-05-01-scheduling-conflict-design.md`.
- First iteration only checks conflicts during therapist assignment in `APPT`.
- Use `60` minutes as default appointment duration.
- Conflict scope is limited to current store.
- `BREAK` therapists may still be recommended, but visibly marked.
- `OFF_DUTY` therapists must not be assignable or recommendable.

### Task 1: Time Overlap And Conflict Helper

**Files:**
- Create: `src/lib/schedulingConflict.ts`
- Test: `src/lib/schedulingConflict.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { hasTimeOverlap, findAppointmentConflicts } from './schedulingConflict';

describe('schedulingConflict', () => {
  it('detects overlap for same-day appointments', () => {
    expect(hasTimeOverlap('2026-05-01', '10:00', 60, '2026-05-01', '10:30', 60)).toBe(true);
    expect(hasTimeOverlap('2026-05-01', '10:00', 60, '2026-05-01', '11:30', 60)).toBe(false);
  });

  it('finds therapist conflicts only inside current store', () => {
    const conflicts = findAppointmentConflicts(
      {
        id: 'A1',
        date: '2026-05-01',
        time: '10:00',
        assignedStaffId: 'S1',
        store_id: 'STORE-001'
      },
      [
        { id: 'A2', date: '2026-05-01', time: '10:30', assignedStaffId: 'S1', store_id: 'STORE-001' },
        { id: 'A3', date: '2026-05-01', time: '10:30', assignedStaffId: 'S1', store_id: 'STORE-002' }
      ],
      []
    );

    expect(conflicts.map((row: any) => row.id)).toEqual(['A2']);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/schedulingConflict.test.ts`

Expected: FAIL with `Cannot find module './schedulingConflict'`

- [ ] **Step 3: Write minimal implementation**

```ts
const DEFAULT_DURATION_MINUTES = 60;

function toMinutes(time: string) {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}

export function hasTimeOverlap(
  leftDate: string,
  leftTime: string,
  leftDuration = DEFAULT_DURATION_MINUTES,
  rightDate: string,
  rightTime: string,
  rightDuration = DEFAULT_DURATION_MINUTES
) {
  if (!leftDate || !rightDate || leftDate !== rightDate) return false;
  const leftStart = toMinutes(leftTime);
  const leftEnd = leftStart + leftDuration;
  const rightStart = toMinutes(rightTime);
  const rightEnd = rightStart + rightDuration;
  return leftStart < rightEnd && rightStart < leftEnd;
}

export function findAppointmentConflicts(target: any, appointments: any[], orders: any[]) {
  return appointments.filter((appointment: any) =>
    appointment.id !== target.id &&
    appointment.store_id === target.store_id &&
    appointment.assignedStaffId &&
    appointment.assignedStaffId === target.assignedStaffId &&
    hasTimeOverlap(target.date, target.time, DEFAULT_DURATION_MINUTES, appointment.date, appointment.time, DEFAULT_DURATION_MINUTES)
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/schedulingConflict.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/schedulingConflict.ts src/lib/schedulingConflict.test.ts
git commit -m "feat: add scheduling conflict helper"
```

### Task 2: Replacement Therapist Recommendation

**Files:**
- Modify: `src/lib/schedulingConflict.ts`
- Modify: `src/lib/schedulingConflict.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/schedulingConflict.test.ts`:

```ts
import { findReplacementTherapists } from './schedulingConflict';

it('recommends same-store therapists without conflicts and excludes OFF_DUTY', () => {
  const replacements = findReplacementTherapists(
    {
      id: 'A1',
      date: '2026-05-01',
      time: '10:00',
      store_id: 'STORE-001'
    },
    [
      { id: 'S1', name: 'Amy', store_id: 'STORE-001', dutyStatus: 'ON_DUTY' },
      { id: 'S2', name: 'Bella', store_id: 'STORE-001', dutyStatus: 'BREAK' },
      { id: 'S3', name: 'Cara', store_id: 'STORE-001', dutyStatus: 'OFF_DUTY' },
      { id: 'S4', name: 'Dan', store_id: 'STORE-002', dutyStatus: 'ON_DUTY' }
    ],
    [
      { id: 'A2', date: '2026-05-01', time: '10:00', assignedStaffId: 'S1', store_id: 'STORE-001' }
    ],
    []
  );

  expect(replacements.map((row: any) => row.id)).toEqual(['S2']);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/schedulingConflict.test.ts`

Expected: FAIL because `findReplacementTherapists` does not exist yet.

- [ ] **Step 3: Write minimal implementation**

Extend `src/lib/schedulingConflict.ts`:

```ts
import { canAssignAppointmentToStaff, getDefaultDutyStatus } from './dutyStatus';

export function findReplacementTherapists(target: any, staff: any[], appointments: any[], orders: any[]) {
  return staff
    .filter((member: any) => canAssignAppointmentToStaff(member, target.store_id))
    .filter((member: any) => {
      const appointmentConflict = appointments.some((appointment: any) =>
        appointment.store_id === target.store_id &&
        appointment.assignedStaffId === member.id &&
        hasTimeOverlap(target.date, target.time, DEFAULT_DURATION_MINUTES, appointment.date, appointment.time, DEFAULT_DURATION_MINUTES)
      );
      return !appointmentConflict;
    })
    .sort((left: any, right: any) => {
      const leftRank = getDefaultDutyStatus(left.dutyStatus) === 'ON_DUTY' ? 0 : 1;
      const rightRank = getDefaultDutyStatus(right.dutyStatus) === 'ON_DUTY' ? 0 : 1;
      return leftRank - rightRank;
    });
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/schedulingConflict.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/schedulingConflict.ts src/lib/schedulingConflict.test.ts
git commit -m "feat: add replacement therapist recommendations"
```

### Task 3: Include In-Progress Order Conflicts

**Files:**
- Modify: `src/lib/schedulingConflict.ts`
- Modify: `src/lib/schedulingConflict.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/schedulingConflict.test.ts`:

```ts
it('treats in-progress orders as therapist conflicts', () => {
  const conflicts = findAppointmentConflicts(
    {
      id: 'A1',
      date: '2026-05-01',
      time: '10:00',
      assignedStaffId: 'S1',
      store_id: 'STORE-001'
    },
    [],
    [
      {
        id: 'O1',
        timestamp: '2026-05-01T10:15:00.000Z',
        assignedStaff: [{ staffId: 'S1' }],
        store_id: 'STORE-001',
        status: 'in_progress'
      }
    ]
  );

  expect(conflicts.map((row: any) => row.id)).toEqual(['O1']);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/schedulingConflict.test.ts`

Expected: FAIL because order conflicts are not included yet.

- [ ] **Step 3: Write minimal implementation**

Extend `findAppointmentConflicts`:

```ts
const orderConflicts = orders.filter((order: any) => {
  if (order.store_id !== target.store_id) return false;
  if (!['in_progress', 'pending_room', 'assigned'].includes(order.status)) return false;
  if (!(order.assignedStaff || []).some((assigned: any) => assigned.staffId === target.assignedStaffId)) return false;

  const orderDate = new Date(order.timestamp || order.createdAt || Date.now()).toISOString().slice(0, 10);
  const orderTime = new Date(order.timestamp || order.createdAt || Date.now()).toTimeString().slice(0, 5);
  return hasTimeOverlap(target.date, target.time, DEFAULT_DURATION_MINUTES, orderDate, orderTime, DEFAULT_DURATION_MINUTES);
});

return [...appointmentConflicts, ...orderConflicts];
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/schedulingConflict.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/schedulingConflict.ts src/lib/schedulingConflict.test.ts
git commit -m "feat: include live order conflicts in scheduling"
```

### Task 4: AppointmentView Conflict Feedback

**Files:**
- Modify: `src/modules/Views.tsx`
- Test: `src/lib/schedulingConflict.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/schedulingConflict.test.ts`:

```ts
it('does not cross-check conflicts between stores', () => {
  const conflicts = findAppointmentConflicts(
    {
      id: 'A1',
      date: '2026-05-01',
      time: '10:00',
      assignedStaffId: 'S1',
      store_id: 'STORE-001'
    },
    [
      { id: 'A2', date: '2026-05-01', time: '10:00', assignedStaffId: 'S1', store_id: 'STORE-002' }
    ],
    []
  );

  expect(conflicts).toHaveLength(0);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/schedulingConflict.test.ts`

Expected: FAIL until store guard is fully enforced in the helper suite.

- [ ] **Step 3: Write minimal implementation**

In `src/modules/Views.tsx`, import helper:

```ts
import { findAppointmentConflicts, findReplacementTherapists } from '../lib/schedulingConflict';
```

Inside `AppointmentView`, for each appointment:

```ts
const selectedAssignableStaff = assignableStaff.find((member: any) => member.id === appt.assignedStaffId);
const evaluatedAppointment = {
  ...appt,
  store_id: appt.store_id || currentStore?.id
};
const conflicts = selectedAssignableStaff
  ? findAppointmentConflicts(evaluatedAppointment, scopedAppointments, scopedOrderHistory)
  : [];
const replacements = conflicts.length > 0
  ? findReplacementTherapists(evaluatedAppointment, assignableStaff, scopedAppointments, scopedOrderHistory)
  : [];
```

Render conflict UI below therapist selector:

```tsx
{conflicts.length > 0 && (
  <div className="mt-3 p-3 bg-rose-50 border border-rose-100 rounded-2xl">
    <div className="text-[9px] font-black text-rose-600 uppercase tracking-widest">技師時間衝突</div>
    <div className="text-[10px] font-bold text-rose-500 mt-1">
      該技師在此時段已有預約或進行中服務，請改派其他技師。
    </div>
  </div>
)}
```

And replacement list:

```tsx
{replacements.length > 0 && (
  <div className="mt-3 flex flex-wrap gap-2">
    {replacements.slice(0, 3).map((member: any) => (
      <button
        key={member.id}
        onClick={() => {
          setAppointments((prev: any[]) =>
            prev.map((row: any) =>
              row.id === appt.id
                ? { ...row, assignedStaffId: member.id, assignedStaffName: member.name }
                : row
            )
          );
        }}
        className="px-3 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-[9px] font-black uppercase tracking-widest"
      >
        {member.name} {member.dutyStatus === 'BREAK' ? '(BREAK)' : ''}
      </button>
    ))}
  </div>
)}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/schedulingConflict.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/lib/schedulingConflict.ts src/lib/schedulingConflict.test.ts
git commit -m "feat: show scheduling conflicts in appointment view"
```

### Task 5: Prevent Conflicted Conversion Flow

**Files:**
- Modify: `src/modules/Views.tsx`
- Test: `src/lib/schedulingConflict.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/schedulingConflict.test.ts`:

```ts
it('allows replacement list to include BREAK therapist but not OFF_DUTY therapist', () => {
  const replacements = findReplacementTherapists(
    { id: 'A1', date: '2026-05-01', time: '12:00', store_id: 'STORE-001' },
    [
      { id: 'S1', name: 'Amy', store_id: 'STORE-001', dutyStatus: 'BREAK' },
      { id: 'S2', name: 'Bella', store_id: 'STORE-001', dutyStatus: 'OFF_DUTY' }
    ],
    [],
    []
  );

  expect(replacements.map((row: any) => row.id)).toEqual(['S1']);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/schedulingConflict.test.ts`

Expected: FAIL until replacement rules are fully aligned.

- [ ] **Step 3: Write minimal implementation**

In `src/modules/Views.tsx`, inside `handleAccept(appt)` guard against conflicted assigned staff:

```ts
const conflicts = appt.assignedStaffId
  ? findAppointmentConflicts(
      { ...appt, store_id: appt.store_id || currentStore?.id },
      scopedAppointments,
      scopedOrderHistory
    )
  : [];

if (conflicts.length > 0) {
  alert('指定技師在此時段已有安排，請先改派其他技師。');
  return;
}
```

This preserves the existing “accept and create order” flow only when the assignment is valid.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/schedulingConflict.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/lib/schedulingConflict.test.ts src/lib/schedulingConflict.ts
git commit -m "feat: block conflicted therapist assignment on accept"
```

### Task 6: Full Verification

**Files:**
- Modify: none expected
- Test: all related suites

- [ ] **Step 1: Run targeted tests**

Run: `npm test -- src/lib/schedulingConflict.test.ts src/lib/dutyStatus.test.ts src/lib/scheduleSummary.test.ts`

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
git add src/lib/schedulingConflict.ts src/lib/schedulingConflict.test.ts src/modules/Views.tsx
git commit -m "feat: add scheduling conflict checks"
```

## Self-Review

### Spec coverage

- Same-store therapist conflict detection: covered in Tasks 1 and 3.
- Replacement therapist recommendation: covered in Tasks 2 and 4.
- `OFF_DUTY` exclusion and `BREAK` inclusion: covered in Tasks 2 and 5.
- APPT conflict UI feedback: covered in Task 4.
- Blocking conflicted accept flow: covered in Task 5.
- Verification and packaging: covered in Task 6.

### Placeholder scan

- No `TODO`, `TBD`, or vague “handle later” steps remain.
- Every task contains concrete code and commands.

### Type consistency

- Helper names remain `hasTimeOverlap`, `findAppointmentConflicts`, and `findReplacementTherapists`.
- Conflict source continues to rely on `appointments` and `orders`.
- Store scope remains based on `store_id`.

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-05-01-scheduling-conflict.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
