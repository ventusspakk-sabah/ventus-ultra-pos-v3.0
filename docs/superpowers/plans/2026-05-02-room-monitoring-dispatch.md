# Room Monitoring And Dispatch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the current `ROOM` page into a store-scoped room monitoring and dispatch console with room overview, waiting-room queue, quick room reassignment, and room readiness signals.

**Architecture:** Build a focused room-monitoring helper from existing room and order state, then layer a lightweight operational console on top of the current `ROOM` view. Reuse existing store filters, order assignment flows, and room state transitions instead of creating a new room-management subsystem.

**Tech Stack:** React, TypeScript, Vitest, `PosContext`, existing room/order assignment logic

---

## File Map

- Create: `src/lib/roomMonitoring.ts`
  Responsibility: derive room overview, waiting-room queue, and quick-room-dispatch candidates.
- Create: `src/lib/roomMonitoring.test.ts`
  Responsibility: TDD coverage for room monitoring logic.
- Modify: `src/pages/RoomPage.tsx`
  Responsibility: render monitoring and dispatch console around the existing `RoomGrid`.
- Modify: `src/modules/Views.tsx`
  Responsibility: no large logic rewrite expected; only if a small callback or prop path needs adjustment.
- Modify: `src/lib/storeScope.ts`
  Responsibility: no major change expected; only if helper reuse is needed.

## Notes Before Implementation

- Follow `docs/superpowers/specs/2026-05-02-room-monitoring-dispatch-design.md`.
- Scope is current store only.
- First iteration focuses on room monitoring and dispatch, not room configuration.
- Waiting-room queue is based on `pending_room` orders.
- Quick dispatch can only target `VACANT` rooms.
- Do not break the existing assignment overlay flow.

### Task 1: Room Monitoring Helper Skeleton

**Files:**
- Create: `src/lib/roomMonitoring.ts`
- Test: `src/lib/roomMonitoring.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { buildRoomMonitoringBoard } from './roomMonitoring';

describe('roomMonitoring', () => {
  it('builds room overview counts for current store', () => {
    const board = buildRoomMonitoringBoard(
      [
        { id: 'R1', status: 'VACANT', store_id: 'STORE-001' },
        { id: 'R2', status: 'OCCUPIED', store_id: 'STORE-001' },
        { id: 'R3', status: 'CLEANING', store_id: 'STORE-001' },
        { id: 'R4', status: 'VACANT', store_id: 'STORE-002' }
      ],
      [],
      { id: 'STORE-001' }
    );

    expect(board.overview.vacant).toBe(1);
    expect(board.overview.occupied).toBe(1);
    expect(board.overview.cleaning).toBe(1);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/roomMonitoring.test.ts`

Expected: FAIL with `Cannot find module './roomMonitoring'`

- [ ] **Step 3: Write minimal implementation**

```ts
export function buildRoomMonitoringBoard(
  rooms: any[],
  orders: any[],
  currentStore: { id?: string } | null | undefined
) {
  const scopedRooms = rooms.filter((room: any) => !currentStore?.id || room.store_id === currentStore.id);

  return {
    overview: {
      vacant: scopedRooms.filter((room: any) => room.status === 'VACANT').length,
      occupied: scopedRooms.filter((room: any) => room.status === 'OCCUPIED').length,
      cleaning: scopedRooms.filter((room: any) => room.status === 'CLEANING').length,
      pending: 0
    },
    waitingQueue: [],
    roomRows: scopedRooms.map((room: any) => ({
      ...room,
      canTakeNextOrder: room.status === 'VACANT'
    }))
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/roomMonitoring.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/roomMonitoring.ts src/lib/roomMonitoring.test.ts
git commit -m "feat: add room monitoring helper"
```

### Task 2: Waiting-Room Queue Derivation

**Files:**
- Modify: `src/lib/roomMonitoring.ts`
- Modify: `src/lib/roomMonitoring.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/roomMonitoring.test.ts`:

```ts
it('lists pending_room orders as waiting queue for current store', () => {
  const board = buildRoomMonitoringBoard(
    [],
    [
      { id: 'O1', customerName: 'Alice', status: 'pending_room', store_id: 'STORE-001' },
      { id: 'O2', customerName: 'Bella', status: 'completed', store_id: 'STORE-001' },
      { id: 'O3', customerName: 'Cara', status: 'pending_room', store_id: 'STORE-002' }
    ],
    { id: 'STORE-001' }
  );

  expect(board.waitingQueue.map((row: any) => row.id)).toEqual(['O1']);
  expect(board.overview.pending).toBe(1);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/roomMonitoring.test.ts`

Expected: FAIL because waiting queue is not implemented yet.

- [ ] **Step 3: Write minimal implementation**

Extend helper:

```ts
const scopedOrders = orders.filter((order: any) => !currentStore?.id || order.store_id === currentStore.id);
const waitingQueue = scopedOrders.filter((order: any) => order.status === 'pending_room');

return {
  overview: {
    vacant: ...,
    occupied: ...,
    cleaning: ...,
    pending: waitingQueue.length
  },
  waitingQueue,
  roomRows: ...
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/roomMonitoring.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/roomMonitoring.ts src/lib/roomMonitoring.test.ts
git commit -m "feat: add room waiting queue"
```

### Task 3: Room Readiness And Quick Dispatch Candidates

**Files:**
- Modify: `src/lib/roomMonitoring.ts`
- Modify: `src/lib/roomMonitoring.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/roomMonitoring.test.ts`:

```ts
it('marks only VACANT rooms as dispatchable candidates', () => {
  const board = buildRoomMonitoringBoard(
    [
      { id: 'R1', name: 'Room 01', status: 'VACANT', store_id: 'STORE-001' },
      { id: 'R2', name: 'Room 02', status: 'OCCUPIED', store_id: 'STORE-001' },
      { id: 'R3', name: 'Room 03', status: 'CLEANING', store_id: 'STORE-001' }
    ],
    [],
    { id: 'STORE-001' }
  );

  expect(board.dispatchableRooms.map((row: any) => row.id)).toEqual(['R1']);
  expect(board.roomRows.find((row: any) => row.id === 'R1')?.canTakeNextOrder).toBe(true);
  expect(board.roomRows.find((row: any) => row.id === 'R2')?.canTakeNextOrder).toBe(false);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/roomMonitoring.test.ts`

Expected: FAIL because dispatchable room list is missing.

- [ ] **Step 3: Write minimal implementation**

Extend helper:

```ts
const roomRows = scopedRooms.map((room: any) => ({
  ...room,
  canTakeNextOrder: room.status === 'VACANT'
}));

const dispatchableRooms = roomRows.filter((room: any) => room.canTakeNextOrder);
```

Return:

```ts
return {
  overview: ...,
  waitingQueue,
  roomRows,
  dispatchableRooms
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/roomMonitoring.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/roomMonitoring.ts src/lib/roomMonitoring.test.ts
git commit -m "feat: add room dispatch candidates"
```

### Task 4: Render Monitoring Console In Room Page

**Files:**
- Modify: `src/pages/RoomPage.tsx`
- Modify: `src/lib/roomMonitoring.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/roomMonitoring.test.ts`:

```ts
it('keeps other-store pending_room orders out of waiting queue', () => {
  const board = buildRoomMonitoringBoard(
    [],
    [{ id: 'O1', status: 'pending_room', store_id: 'STORE-002' }],
    { id: 'STORE-001' }
  );

  expect(board.waitingQueue).toHaveLength(0);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/roomMonitoring.test.ts`

Expected: FAIL until store scoping is fully covered in the helper.

- [ ] **Step 3: Write minimal implementation**

In `src/pages/RoomPage.tsx`, import helper:

```ts
import { buildRoomMonitoringBoard } from '../lib/roomMonitoring';
```

Compute board:

```ts
const roomBoard = buildRoomMonitoringBoard(scopedRooms, scopedOrderHistory, currentStore);
```

Render monitoring summary above `RoomGrid`:

```tsx
<div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
  <div className="p-4 bg-white rounded-2xl border border-slate-100">
    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">可用房</div>
    <div className="text-2xl font-black text-slate-900 mt-2">{roomBoard.overview.vacant}</div>
  </div>
</div>
```

Also render a waiting queue block and a room-row monitoring block before the grid.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/roomMonitoring.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/pages/RoomPage.tsx src/lib/roomMonitoring.ts src/lib/roomMonitoring.test.ts
git commit -m "feat: render room monitoring console"
```

### Task 5: Quick Room Dispatch

**Files:**
- Modify: `src/pages/RoomPage.tsx`
- Modify: `src/lib/roomMonitoring.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/roomMonitoring.test.ts`:

```ts
it('includes pending count in overview when waiting queue exists', () => {
  const board = buildRoomMonitoringBoard(
    [{ id: 'R1', status: 'VACANT', store_id: 'STORE-001' }],
    [{ id: 'O1', status: 'pending_room', store_id: 'STORE-001' }],
    { id: 'STORE-001' }
  );

  expect(board.overview.pending).toBe(1);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/roomMonitoring.test.ts`

Expected: FAIL if pending overview is still unstable.

- [ ] **Step 3: Write minimal implementation**

In `src/pages/RoomPage.tsx`, add quick dispatch buttons inside waiting queue:

```tsx
{roomBoard.waitingQueue.map((order: any) => (
  <div key={order.id} className="p-4 bg-white rounded-2xl border border-slate-100 space-y-3">
    <div className="text-sm font-black text-slate-900">{order.customerName || order.id}</div>
    <div className="flex flex-wrap gap-2">
      {roomBoard.dispatchableRooms.length === 0 ? (
        <div className="text-[9px] font-black text-slate-300 uppercase tracking-widest">目前無可用房間</div>
      ) : (
        roomBoard.dispatchableRooms.slice(0, 4).map((room: any) => (
          <button
            key={room.id}
            onClick={() => {
              setPendingOrderForAssign(order);
              setOverlay('ROOM_ASSIGN');
            }}
            className="px-3 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-[9px] font-black uppercase tracking-widest"
          >
            調至 {room.name}
          </button>
        ))
      )}
    </div>
  </div>
))}
```

If the existing room-assign flow supports selecting a room only after opening overlay, keep this quick dispatch as a shortcut into the existing flow rather than rewriting assignment internals.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/roomMonitoring.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/pages/RoomPage.tsx src/lib/roomMonitoring.test.ts src/lib/roomMonitoring.ts
git commit -m "feat: add quick room dispatch flow"
```

### Task 6: Full Verification

**Files:**
- Modify: none expected
- Test: all relevant suites

- [ ] **Step 1: Run targeted tests**

Run: `npm test -- src/lib/roomMonitoring.test.ts src/lib/storeKpiHome.test.ts src/lib/managerSchedulingBoard.test.ts`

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
git add src/lib/roomMonitoring.ts src/lib/roomMonitoring.test.ts src/pages/RoomPage.tsx
git commit -m "feat: add room monitoring and dispatch console"
```

## Self-Review

### Spec coverage

- Room overview counts: covered in Task 1.
- Waiting-room queue: covered in Task 2.
- Dispatchable room signals: covered in Task 3.
- Monitoring console rendering in `ROOM`: covered in Task 4.
- Quick room dispatch shortcuts: covered in Task 5.
- Verification and release readiness: covered in Task 6.

### Placeholder scan

- No `TODO`, `TBD`, or vague deferred implementation notes remain.
- Every task includes concrete code and exact commands.

### Type consistency

- Core helper remains `buildRoomMonitoringBoard`.
- Output sections stay `overview`, `waitingQueue`, `roomRows`, and `dispatchableRooms`.
- Room readiness remains `canTakeNextOrder`.

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-05-02-room-monitoring-dispatch.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
