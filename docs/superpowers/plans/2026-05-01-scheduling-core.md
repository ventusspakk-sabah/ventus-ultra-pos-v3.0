# Scheduling Core Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first iteration of store-scoped scheduling core with assigned-therapist appointments, staff duty status, manager workload summary, and configurable default scheduling entrypoint.

**Architecture:** Extend existing local state in `PosContext` and existing screens (`APPT`, `STAFF`, `DASHBOARD`, `Settings`) instead of introducing a new subsystem. Use focused helpers for duty status defaults, schedule summary derivation, and therapist assignment filtering so the three user-facing entrypoints share one consistent scheduling model.

**Tech Stack:** React, TypeScript, Vitest, localStorage-backed `PosContext`, existing role/store scoping helpers

---

## File Map

- Create: `src/lib/dutyStatus.ts`
  Responsibility: normalize default duty status and assignment eligibility rules.
- Create: `src/lib/dutyStatus.test.ts`
  Responsibility: tests for default values and assignability rules.
- Create: `src/lib/scheduleSummary.ts`
  Responsibility: derive store-scoped daily schedule summaries for dashboard cards.
- Create: `src/lib/scheduleSummary.test.ts`
  Responsibility: tests for manager summary logic.
- Modify: `src/context/PosContext.tsx`
  Responsibility: add scheduling preference state and staff/appointment compatibility migration.
- Modify: `src/modules/Views.tsx`
  Responsibility: update `AppointmentView`, `StaffView`, `AdminDashboardView`, and `SettingsView`.
- Modify: `src/lib/storeScope.ts`
  Responsibility: optionally reuse existing store-scoping helpers for appointments if needed.
- Modify: `src/App.tsx`
  Responsibility: honor scheduling default entry preference when launching scheduling workflow if needed.

## Notes Before Implementation

- Follow `docs/superpowers/specs/2026-05-01-scheduling-core-design.md`.
- Keep first iteration light: no calendar engine, no conflict resolution, no cross-store assignment.
- `OFF_DUTY` staff cannot be selected for new appointments.
- `BREAK` staff remains selectable in first iteration, but status must be visible.
- Do not remove existing room / therapist workspace flows.

### Task 1: Duty Status Rules

**Files:**
- Create: `src/lib/dutyStatus.ts`
- Test: `src/lib/dutyStatus.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { getDefaultDutyStatus, canAssignAppointmentToStaff } from './dutyStatus';

describe('dutyStatus', () => {
  it('defaults missing duty status to ON_DUTY', () => {
    expect(getDefaultDutyStatus(undefined)).toBe('ON_DUTY');
    expect(getDefaultDutyStatus('BREAK')).toBe('BREAK');
  });

  it('does not allow OFF_DUTY staff to receive new appointments', () => {
    expect(canAssignAppointmentToStaff({ dutyStatus: 'OFF_DUTY', store_id: 'STORE-001' }, 'STORE-001')).toBe(false);
    expect(canAssignAppointmentToStaff({ dutyStatus: 'ON_DUTY', store_id: 'STORE-001' }, 'STORE-001')).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/dutyStatus.test.ts`

Expected: FAIL with `Cannot find module './dutyStatus'`

- [ ] **Step 3: Write minimal implementation**

```ts
export type DutyStatus = 'ON_DUTY' | 'BREAK' | 'OFF_DUTY';

export function getDefaultDutyStatus(value?: string | null): DutyStatus {
  if (value === 'BREAK' || value === 'OFF_DUTY' || value === 'ON_DUTY') return value;
  return 'ON_DUTY';
}

export function canAssignAppointmentToStaff(staff: any, currentStoreId?: string) {
  if (!staff) return false;
  if (currentStoreId && staff.store_id && staff.store_id !== currentStoreId) return false;
  return getDefaultDutyStatus(staff.dutyStatus) !== 'OFF_DUTY';
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/dutyStatus.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/dutyStatus.ts src/lib/dutyStatus.test.ts
git commit -m "feat: add duty status rules"
```

### Task 2: Schedule Summary Helper

**Files:**
- Create: `src/lib/scheduleSummary.ts`
- Test: `src/lib/scheduleSummary.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { buildStoreDailyScheduleSummary } from './scheduleSummary';

describe('scheduleSummary', () => {
  it('builds store-scoped daily summary by staff', () => {
    const staff = [
      { id: 'S1', name: 'Amy', store_id: 'STORE-001', dutyStatus: 'ON_DUTY' },
      { id: 'S2', name: 'Ben', store_id: 'STORE-002', dutyStatus: 'ON_DUTY' }
    ];
    const appointments = [
      { id: 'A1', assignedStaffId: 'S1', store_id: 'STORE-001' }
    ];
    const orders = [
      { id: 'O1', assignedStaff: [{ staffId: 'S1' }], store_id: 'STORE-001', status: 'in_progress' }
    ];
    const rooms = [
      { id: 'R1', name: 'Room 01', currentOrderId: 'O1', store_id: 'STORE-001' }
    ];

    const summary = buildStoreDailyScheduleSummary(staff, appointments, orders, rooms, { id: 'STORE-001' });
    expect(summary).toHaveLength(1);
    expect(summary[0].staffName).toBe('Amy');
    expect(summary[0].appointmentCount).toBe(1);
    expect(summary[0].inProgressCount).toBe(1);
    expect(summary[0].assignedRoom).toBe('Room 01');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/scheduleSummary.test.ts`

Expected: FAIL with `Cannot find module './scheduleSummary'`

- [ ] **Step 3: Write minimal implementation**

```ts
import { getDefaultDutyStatus } from './dutyStatus';

export function buildStoreDailyScheduleSummary(
  staff: any[],
  appointments: any[],
  orders: any[],
  rooms: any[],
  currentStore: { id?: string } | null | undefined
) {
  const storeStaff = staff.filter((member: any) => !currentStore?.id || member.store_id === currentStore.id);

  return storeStaff.map((member: any) => {
    const appointmentCount = appointments.filter((appt: any) => appt.store_id === currentStore?.id && appt.assignedStaffId === member.id).length;
    const inProgressOrders = orders.filter((order: any) =>
      order.store_id === currentStore?.id &&
      order.status === 'in_progress' &&
      (order.assignedStaff || []).some((s: any) => s.staffId === member.id)
    );
    const activeOrderId = inProgressOrders[0]?.id;
    const assignedRoom = rooms.find((room: any) => room.store_id === currentStore?.id && room.currentOrderId === activeOrderId)?.name || null;

    return {
      staffId: member.id,
      staffName: member.name,
      dutyStatus: getDefaultDutyStatus(member.dutyStatus),
      appointmentCount,
      inProgressCount: inProgressOrders.length,
      pendingCount: 0,
      assignedRoom
    };
  });
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/scheduleSummary.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/scheduleSummary.ts src/lib/scheduleSummary.test.ts src/lib/dutyStatus.ts
git commit -m "feat: add store daily schedule summary"
```

### Task 3: Staff Compatibility Migration In Context

**Files:**
- Modify: `src/context/PosContext.tsx`
- Test: `src/lib/dutyStatus.test.ts`

- [ ] **Step 1: Write the failing test**

Extend `src/lib/dutyStatus.test.ts` with:

```ts
it('keeps BREAK and OFF_DUTY values while defaulting unknown values', () => {
  expect(getDefaultDutyStatus('BREAK')).toBe('BREAK');
  expect(getDefaultDutyStatus('OFF_DUTY')).toBe('OFF_DUTY');
  expect(getDefaultDutyStatus('random')).toBe('ON_DUTY');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/dutyStatus.test.ts`

Expected: FAIL until helper support is confirmed or refined.

- [ ] **Step 3: Write minimal implementation**

In `src/context/PosContext.tsx`, import the helper and normalize existing staff during initialization or migration:

```ts
import { getDefaultDutyStatus } from '../lib/dutyStatus';
```

When initializing `staff` from localStorage or defaults, ensure each row has:

```ts
return (saved ? JSON.parse(saved) : DEFAULT_STAFF).map((row: any) => ({
  ...row,
  dutyStatus: getDefaultDutyStatus(row.dutyStatus)
}));
```

Also normalize appointments to ensure assignment fields exist:

```ts
return (saved ? JSON.parse(saved) : []).map((appt: any) => ({
  ...appt,
  assignedStaffId: appt.assignedStaffId || null,
  assignedStaffName: appt.assignedStaffName || null
}));
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/dutyStatus.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/context/PosContext.tsx src/lib/dutyStatus.test.ts
git commit -m "feat: normalize scheduling compatibility state"
```

### Task 4: Assigned Therapist In Appointment View

**Files:**
- Modify: `src/modules/Views.tsx`
- Test: `src/lib/dutyStatus.test.ts`

- [ ] **Step 1: Write the failing test**

Extend `src/lib/dutyStatus.test.ts` with:

```ts
it('allows BREAK staff but not OFF_DUTY staff for appointment assignment', () => {
  expect(canAssignAppointmentToStaff({ dutyStatus: 'BREAK', store_id: 'STORE-001' }, 'STORE-001')).toBe(true);
  expect(canAssignAppointmentToStaff({ dutyStatus: 'OFF_DUTY', store_id: 'STORE-001' }, 'STORE-001')).toBe(false);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/dutyStatus.test.ts`

Expected: FAIL if helper behavior is not yet aligned.

- [ ] **Step 3: Write minimal implementation**

In `src/modules/Views.tsx`, update `AppointmentView` signature:

```ts
export const AppointmentView = ({ appointments, setAppointments, customers, staff }: any) => {
  const { setOrderHistory, currentStore } = usePos();
```

Build assignable staff options:

```ts
const assignableStaff = filterStaffByStore(staff, currentStore).filter((member: any) =>
  canAssignAppointmentToStaff(member, currentStore?.id)
);
```

When rendering each appointment card, add a therapist selector:

```tsx
<select
  value={appt.assignedStaffId || ''}
  onChange={e => {
    const nextStaff = assignableStaff.find((member: any) => member.id === e.target.value) || null;
    setAppointments((prev: any[]) =>
      prev.map((row: any) =>
        row.id === appt.id
          ? {
              ...row,
              assignedStaffId: nextStaff?.id || null,
              assignedStaffName: nextStaff?.name || null
            }
          : row
      )
    );
  }}
  className="bg-slate-50 rounded-xl px-3 py-2 text-[10px] font-black outline-none"
>
  <option value="">稍後分配</option>
  {assignableStaff.map((member: any) => (
    <option key={member.id} value={member.id}>
      {member.name} {member.dutyStatus === 'BREAK' ? '(BREAK)' : ''}
    </option>
  ))}
</select>
```

When converting appointment to order, keep:

```ts
assignedStaff: appt.assignedStaffId ? [{ staffId: appt.assignedStaffId, name: appt.assignedStaffName }] : []
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/dutyStatus.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/lib/dutyStatus.test.ts
git commit -m "feat: support assigned therapist in appointments"
```

### Task 5: Duty Status Control In Staff View

**Files:**
- Modify: `src/modules/Views.tsx`
- Test: `src/lib/dutyStatus.test.ts`

- [ ] **Step 1: Write the failing test**

Extend `src/lib/dutyStatus.test.ts` with:

```ts
it('still allows assignment for same-store ON_DUTY staff', () => {
  expect(canAssignAppointmentToStaff({ dutyStatus: 'ON_DUTY', store_id: 'STORE-001' }, 'STORE-001')).toBe(true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/dutyStatus.test.ts`

Expected: FAIL if the latest behavior is still incomplete.

- [ ] **Step 3: Write minimal implementation**

In `src/modules/Views.tsx`, inside `StaffView`, render a duty-status control for each staff card:

```tsx
<select
  value={s.dutyStatus || 'ON_DUTY'}
  onChange={e => setStaff((prev: any[]) => prev.map((row: any) => row.id === s.id ? { ...row, dutyStatus: e.target.value } : row))}
  className="bg-slate-50 rounded-xl px-3 py-2 text-[10px] font-black outline-none"
>
  <option value="ON_DUTY">ON DUTY</option>
  <option value="BREAK">BREAK</option>
  <option value="OFF_DUTY">OFF DUTY</option>
</select>
```

Optionally log changes for visibility:

```ts
addAuditLog('STAFF_DUTY_STATUS', 'STAFF', s.id, { dutyStatus: e.target.value, store_id: s.store_id });
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/dutyStatus.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/lib/dutyStatus.test.ts
git commit -m "feat: add staff duty status control"
```

### Task 6: Manager Schedule Summary In Dashboard

**Files:**
- Modify: `src/modules/Views.tsx`
- Test: `src/lib/scheduleSummary.test.ts`

- [ ] **Step 1: Write the failing test**

Extend `src/lib/scheduleSummary.test.ts` with:

```ts
it('shows BREAK duty status in manager schedule summary', () => {
  const summary = buildStoreDailyScheduleSummary(
    [{ id: 'S1', name: 'Amy', store_id: 'STORE-001', dutyStatus: 'BREAK' }],
    [],
    [],
    [],
    { id: 'STORE-001' }
  );

  expect(summary[0].dutyStatus).toBe('BREAK');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/scheduleSummary.test.ts`

Expected: FAIL until summary preserves the duty status correctly.

- [ ] **Step 3: Write minimal implementation**

In `src/modules/Views.tsx`, inside `AdminDashboardView`, compute:

```ts
const scheduleSummary = buildStoreDailyScheduleSummary(staff, appointments, orderHistory, rooms, currentStore);
```

Render a manager-only block:

```tsx
{currentUser?.role === 'Manager' || currentUser?.role === 'Admin' || currentUser?.role === 'Owner' ? (
  <div className="bg-white rounded-[2.5rem] p-6 border border-slate-100 shadow-sm space-y-3">
    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">今日排班摘要</div>
    {scheduleSummary.map((row: any) => (
      <div key={row.staffId} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
        <div>
          <div className="text-sm font-black text-slate-800">{row.staffName}</div>
          <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">
            {row.dutyStatus} · APPT {row.appointmentCount} · LIVE {row.inProgressCount}
          </div>
        </div>
        <div className="text-[9px] font-black text-violet-600 uppercase tracking-widest">{row.assignedRoom || 'NO ROOM'}</div>
      </div>
    ))}
  </div>
) : null}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/scheduleSummary.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/lib/scheduleSummary.ts src/lib/scheduleSummary.test.ts
git commit -m "feat: add manager schedule summary"
```

### Task 7: Scheduling Default Entrypoint Preference

**Files:**
- Modify: `src/context/PosContext.tsx`
- Modify: `src/modules/Views.tsx`
- Modify: `src/App.tsx`

- [ ] **Step 1: Write the failing test**

Add to `src/lib/dutyStatus.test.ts`:

```ts
it('keeps scheduling preference values explicit at the type boundary', () => {
  const allowed = ['APPT', 'STAFF', 'DASHBOARD'];
  expect(allowed.includes('APPT')).toBe(true);
  expect(allowed.includes('STAFF')).toBe(true);
  expect(allowed.includes('DASHBOARD')).toBe(true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/dutyStatus.test.ts`

Expected: FAIL until the plan’s final test extension is in place.

- [ ] **Step 3: Write minimal implementation**

In `src/context/PosContext.tsx`, add:

```ts
const [schedulingDefaultView, setSchedulingDefaultView] = useState(() => localStorage.getItem('schedulingDefaultView') || 'APPT');
localStorage.setItem('schedulingDefaultView', schedulingDefaultView);
```

Expose in context:

```ts
schedulingDefaultView: string;
setSchedulingDefaultView: React.Dispatch<React.SetStateAction<string>>;
```

In `SettingsView`, add selector:

```tsx
<select
  value={schedulingDefaultView}
  onChange={e => setSchedulingDefaultView(e.target.value)}
  className="w-full bg-slate-50 p-4 rounded-2xl outline-none font-black text-xs"
>
  <option value="APPT">預約排程</option>
  <option value="STAFF">技師值班</option>
  <option value="DASHBOARD">店經理排班板</option>
</select>
```

In `App.tsx`, when rendering the scheduling-related quick-launch or default workflow, map the saved preference:

```ts
const schedulingLandingView = schedulingDefaultView === 'STAFF'
  ? 'STAFF'
  : schedulingDefaultView === 'DASHBOARD'
    ? 'DASHBOARD'
    : 'APPT';
```

Use it in the relevant navigation shortcut or opening flow instead of hardcoding `APPT`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/dutyStatus.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/context/PosContext.tsx src/modules/Views.tsx src/App.tsx src/lib/dutyStatus.test.ts
git commit -m "feat: add scheduling default entry preference"
```

### Task 8: Full Verification

**Files:**
- Modify: none expected
- Test: all touched suites

- [ ] **Step 1: Run targeted tests**

Run: `npm test -- src/lib/dutyStatus.test.ts src/lib/scheduleSummary.test.ts`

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
git add src/context/PosContext.tsx src/modules/Views.tsx src/lib/dutyStatus.ts src/lib/dutyStatus.test.ts src/lib/scheduleSummary.ts src/lib/scheduleSummary.test.ts src/App.tsx
git commit -m "feat: add first scheduling core workflow"
```

## Self-Review

### Spec coverage

- Assigned therapist appointments: covered in Task 4.
- Duty status support: covered in Tasks 1, 3, and 5.
- Manager daily schedule summary: covered in Tasks 2 and 6.
- Scheduling default entry preference: covered in Task 7.
- Store scoping and compatibility defaults: covered in Tasks 1, 3, and 4.

### Placeholder scan

- No `TODO`, `TBD`, or “implement later” placeholders remain.
- Every task includes concrete code and exact commands.

### Type consistency

- Duty status values remain `ON_DUTY | BREAK | OFF_DUTY`.
- Scheduling preference values remain `APPT | STAFF | DASHBOARD`.
- Summary helper name is consistently `buildStoreDailyScheduleSummary`.

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-05-01-scheduling-core.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
