# ROOM Visual Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a ROOM layout mode that lets each store configure room categories, capacity, color, shape, and simple placed furniture elements while preserving the existing room monitoring flow.

**Architecture:** Keep the current room monitoring model and extend room entities with layout metadata. A small helper layer will manage store-scoped layout normalization and element placement, while `RoomPage.tsx` will offer two modes: monitoring and layout. The first version uses simple absolute-position blocks and lightweight state updates instead of introducing a canvas library.

**Tech Stack:** React, TypeScript, existing `usePos` state, localStorage-backed app state, Vitest

---

## File Structure

- Create: `src/lib/roomLayout.ts`
  - Responsibility: normalize room layout metadata, create store-scoped layout elements, and filter by store
- Create: `src/lib/roomLayout.test.ts`
  - Responsibility: verify room defaults, store isolation, and element creation
- Modify: `src/context/PosContext.tsx`
  - Responsibility: persist layout-aware room data and store-scoped layout elements in shared app state
- Modify: `src/pages/RoomPage.tsx`
  - Responsibility: add monitor/layout mode switch, room config actions, layout editor, and furniture placement UI
- Modify: `src/lib/roomMonitoring.ts`
  - Responsibility: enrich monitoring rows with new room metadata without breaking dispatch behavior

### Task 1: Add Room Layout Helper With Failing Tests

**Files:**
- Create: `src/lib/roomLayout.test.ts`
- Create: `src/lib/roomLayout.ts`

- [ ] **Step 1: Write the failing tests for room defaults**

Create `src/lib/roomLayout.test.ts` with:

```ts
import { describe, expect, it } from 'vitest';
import {
  createLayoutElement,
  ensureRoomLayoutDefaults,
  filterLayoutElementsByStore
} from './roomLayout';

describe('roomLayout', () => {
  it('fills room layout defaults for category, capacity, color and shape', () => {
    const room = ensureRoomLayoutDefaults({ id: 'R1', name: 'Room 01', store_id: 'STORE-001' });
    expect(room.category).toBe('單人房');
    expect(room.capacity).toBe(1);
    expect(room.color).toBe('violet');
    expect(room.shape).toBe('rounded');
  });

  it('creates a layout element for the given store', () => {
    const element = createLayoutElement('STORE-001', 'BED');
    expect(element.store_id).toBe('STORE-001');
    expect(element.type).toBe('BED');
  });

  it('filters layout elements by current store', () => {
    const rows = [
      { id: 'E1', store_id: 'STORE-001', type: 'BED' },
      { id: 'E2', store_id: 'STORE-002', type: 'SOFA' }
    ];
    expect(filterLayoutElementsByStore(rows, { id: 'STORE-001' })).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run:

```bash
npm test -- src/lib/roomLayout.test.ts
```

Expected:

- FAIL because `./roomLayout` does not exist yet

- [ ] **Step 3: Write the minimal helper implementation**

Create `src/lib/roomLayout.ts` with:

```ts
type StoreRef = { id?: string } | null | undefined;

export function ensureRoomLayoutDefaults(room: any) {
  return {
    ...room,
    category: room?.category || '單人房',
    capacity: Number(room?.capacity || 1),
    color: room?.color || 'violet',
    shape: room?.shape || 'rounded',
    layoutX: Number(room?.layoutX || 40),
    layoutY: Number(room?.layoutY || 40)
  };
}

export function createLayoutElement(storeId: string, type: string) {
  return {
    id: `LAYOUT-${type}-${Date.now()}`,
    store_id: storeId,
    type,
    label: type,
    x: 80,
    y: 80,
    color: 'slate'
  };
}

export function filterLayoutElementsByStore(rows: any[], currentStore: StoreRef) {
  return (rows || []).filter((row: any) => !currentStore?.id || row.store_id === currentStore.id);
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run:

```bash
npm test -- src/lib/roomLayout.test.ts
```

Expected:

- PASS

- [ ] **Step 5: Commit**

If git is available:

```bash
git add src/lib/roomLayout.ts src/lib/roomLayout.test.ts
git commit -m "feat: add room layout helper"
```

Otherwise skip and report honestly.

### Task 2: Extend Room Monitoring Rows With Layout Metadata

**Files:**
- Modify: `src/lib/roomMonitoring.test.ts`
- Modify: `src/lib/roomMonitoring.ts`
- Reference: `src/lib/roomLayout.ts`

- [ ] **Step 1: Write the failing test for layout-aware room rows**

Append to `src/lib/roomMonitoring.test.ts`:

```ts
it('keeps category and capacity metadata on room rows', () => {
  const board = buildRoomMonitoringBoard(
    [
      {
        id: 'R1',
        name: 'VIP 01',
        status: 'VACANT',
        store_id: 'STORE-001',
        category: 'VIP 房',
        capacity: 2,
        color: 'amber',
        shape: 'rounded'
      }
    ],
    [],
    { id: 'STORE-001' }
  );

  expect(board.roomRows[0].category).toBe('VIP 房');
  expect(board.roomRows[0].capacity).toBe(2);
  expect(board.roomRows[0].color).toBe('amber');
  expect(board.roomRows[0].shape).toBe('rounded');
});
```

- [ ] **Step 2: Run the test to verify it fails if metadata is not normalized**

Run:

```bash
npm test -- src/lib/roomMonitoring.test.ts
```

Expected:

- FAIL only if room metadata is not passed through or normalized

- [ ] **Step 3: Update monitoring board to normalize layout fields**

In `src/lib/roomMonitoring.ts`, import:

```ts
import { ensureRoomLayoutDefaults } from './roomLayout';
```

Then replace the room row mapping with:

```ts
  const roomRows = scopedRooms.map((room: any) => {
    const normalized = ensureRoomLayoutDefaults(room);
    return {
      ...normalized,
      canTakeNextOrder: normalized.status === 'VACANT'
    };
  });
```

- [ ] **Step 4: Run the tests to verify it passes**

Run:

```bash
npm test -- src/lib/roomMonitoring.test.ts src/lib/roomLayout.test.ts
```

Expected:

- PASS

- [ ] **Step 5: Commit**

If git is available:

```bash
git add src/lib/roomMonitoring.ts src/lib/roomMonitoring.test.ts src/lib/roomLayout.ts src/lib/roomLayout.test.ts
git commit -m "feat: normalize room layout metadata"
```

Otherwise skip and report.

### Task 3: Add Store-Scoped Layout Elements To Shared State

**Files:**
- Modify: `src/context/PosContext.tsx`
- Reference: `src/lib/roomLayout.ts`

- [ ] **Step 1: Add a failing test for element labels**

Append to `src/lib/roomLayout.test.ts`:

```ts
it('creates readable labels for known furniture types', () => {
  expect(createLayoutElement('STORE-001', 'BED').label).toBe('床');
  expect(createLayoutElement('STORE-001', 'SOFA').label).toBe('沙發');
  expect(createLayoutElement('STORE-001', 'COUNTER').label).toBe('柜台');
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run:

```bash
npm test -- src/lib/roomLayout.test.ts
```

Expected:

- FAIL because labels are still raw type names

- [ ] **Step 3: Improve helper and wire shared state**

Update `src/lib/roomLayout.ts`:

```ts
const elementLabels: Record<string, string> = {
  BED: '床',
  SOFA: '沙發',
  COUNTER: '柜台'
};

export function createLayoutElement(storeId: string, type: string) {
  return {
    id: `LAYOUT-${type}-${Date.now()}`,
    store_id: storeId,
    type,
    label: elementLabels[type] || type,
    x: 80,
    y: 80,
    color: 'slate'
  };
}
```

In `src/context/PosContext.tsx`:

1. Extend `PosContextType` with:

```ts
  layoutElements: any[];
  setLayoutElements: React.Dispatch<React.SetStateAction<any[]>>;
```

2. Add state:

```ts
  const [layoutElements, setLayoutElements] = useState<any[]>(() => {
    const saved = localStorage.getItem('layoutElements');
    return saved ? JSON.parse(saved) : [];
  });
```

3. Persist it in the existing localStorage effect:

```ts
    localStorage.setItem('layoutElements', JSON.stringify(layoutElements));
```

4. Add it to the provider value:

```ts
      layoutElements, setLayoutElements,
```

5. Add `layoutElements` to the persistence effect dependency list.

- [ ] **Step 4: Run the tests to verify helper behavior passes**

Run:

```bash
npm test -- src/lib/roomLayout.test.ts
```

Expected:

- PASS

- [ ] **Step 5: Commit**

If git is available:

```bash
git add src/context/PosContext.tsx src/lib/roomLayout.ts src/lib/roomLayout.test.ts
git commit -m "feat: add store layout element state"
```

Otherwise skip and report.

### Task 4: Add Layout Mode To RoomPage

**Files:**
- Modify: `src/pages/RoomPage.tsx`
- Reference: `src/lib/roomLayout.ts`

- [ ] **Step 1: Add a failing test for default room coordinates**

Append to `src/lib/roomLayout.test.ts`:

```ts
it('assigns default layout coordinates to rooms', () => {
  const room = ensureRoomLayoutDefaults({ id: 'R1', store_id: 'STORE-001' });
  expect(room.layoutX).toBe(40);
  expect(room.layoutY).toBe(40);
});
```

- [ ] **Step 2: Run the test to confirm it fails only if defaults are missing**

Run:

```bash
npm test -- src/lib/roomLayout.test.ts
```

Expected:

- PASS if already covered
- If PASS, continue without helper changes

- [ ] **Step 3: Implement monitor/layout mode UI**

In `src/pages/RoomPage.tsx`:

1. Import:

```ts
import { createLayoutElement, ensureRoomLayoutDefaults, filterLayoutElementsByStore } from '../lib/roomLayout';
```

2. Destructure from context:

```ts
    layoutElements,
    setLayoutElements
```

3. Add local mode state:

```ts
  const [roomMode, setRoomMode] = useState<'MONITOR' | 'LAYOUT'>('MONITOR');
  const [selectedLayoutRoomId, setSelectedLayoutRoomId] = useState<string | null>(null);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
```

4. Normalize scoped rooms and layout elements:

```ts
  const layoutRooms = scopedRooms.map((room: any) => ensureRoomLayoutDefaults(room));
  const scopedLayoutElements = filterLayoutElementsByStore(layoutElements, currentStore);
```

5. Add mode switch buttons in the page header:

```tsx
<div className="flex items-center gap-2">
  <button
    onClick={() => setRoomMode('MONITOR')}
    className={roomMode === 'MONITOR' ? '...' : '...'}
  >
    監控模式
  </button>
  <button
    onClick={() => setRoomMode('LAYOUT')}
    className={roomMode === 'LAYOUT' ? '...' : '...'}
  >
    佈局模式
  </button>
</div>
```

6. In layout mode, render:

- left tool panel:
  - 新增房間
  - 新增床
  - 新增沙發
  - 新增柜台
- center layout canvas:
  - absolutely positioned room blocks from `layoutRooms`
  - absolutely positioned furniture blocks from `scopedLayoutElements`
- right config panel:
  - room name
  - category
  - capacity
  - color
  - shape
  - delete

7. Adding a room should use:

```ts
createRoomForStore(currentStore.id, `Room ${String(layoutRooms.length + 1).padStart(2, '0')}`)
```

then wrap with:

```ts
ensureRoomLayoutDefaults(newRoom)
```

8. Adding furniture should use:

```ts
setLayoutElements((prev: any[]) => [...prev, createLayoutElement(currentStore.id, 'BED')]);
```

and similarly for `SOFA` / `COUNTER`.

9. Moving a room or element can be implemented with simple directional nudges first:

```tsx
<button onClick={() => move selected x - 20}>左</button>
<button onClick={() => move selected x + 20}>右</button>
<button onClick={() => move selected y - 20}>上</button>
<button onClick={() => move selected y + 20}>下</button>
```

This satisfies “摆位 / 调整位置” without requiring complex drag code in the first pass.

- [ ] **Step 4: Run targeted tests after UI wiring**

Run:

```bash
npm test -- src/lib/roomLayout.test.ts src/lib/roomMonitoring.test.ts
```

Expected:

- PASS

- [ ] **Step 5: Commit**

If git is available:

```bash
git add src/pages/RoomPage.tsx src/context/PosContext.tsx src/lib/roomLayout.ts src/lib/roomLayout.test.ts src/lib/roomMonitoring.ts src/lib/roomMonitoring.test.ts
git commit -m "feat: add room layout mode"
```

Otherwise skip and report.

### Task 5: Verify Layout Isolation And Non-Regression

**Files:**
- Verify: `src/pages/RoomPage.tsx`
- Verify: `src/context/PosContext.tsx`
- Verify: `src/lib/roomLayout.ts`
- Verify: `src/lib/roomMonitoring.ts`
- Test: `src/lib/roomLayout.test.ts`
- Test: `src/lib/roomMonitoring.test.ts`

- [ ] **Step 1: Run focused test suites**

Run:

```bash
npm test -- src/lib/roomLayout.test.ts src/lib/roomMonitoring.test.ts
```

Expected:

- PASS

- [ ] **Step 2: Run type-check validation**

Run:

```bash
npm run lint
```

Expected:

- PASS

- [ ] **Step 3: Run build verification**

Run:

```bash
npm run build
```

Expected:

- PASS

- [ ] **Step 4: Manual behavior checklist**

Confirm from implementation that:

- ROOM can switch between monitoring and layout modes
- rooms retain category / capacity / color / shape
- stores keep separate layout data
- furniture can be added for the current store
- monitoring cards still show room readiness and queue

Expected result: the new layout system extends ROOM without breaking dispatch behavior.

- [ ] **Step 5: Commit**

If git is available:

```bash
git add src/pages/RoomPage.tsx src/context/PosContext.tsx src/lib/roomLayout.ts src/lib/roomLayout.test.ts src/lib/roomMonitoring.ts src/lib/roomMonitoring.test.ts
git commit -m "test: verify room visual layout flow"
```

If not, skip and report the real environment constraint.
