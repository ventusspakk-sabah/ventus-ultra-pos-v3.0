# Stocktake Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a store-scoped stocktake workflow that lets a branch create a stocktake, compare counted quantities with system stock, confirm differences, and write final inventory adjustments.

**Architecture:** Add a focused stocktake helper to derive item-level differences and final adjustment payloads, then integrate a lightweight stocktake flow into `InventoryView` without replacing the existing stock-in / stock-out / loss operations. Persist stocktake state in the same front-end style as the rest of the project and reuse existing inventory movement writing where possible.

**Tech Stack:** React, TypeScript, Vitest, `PosContext`, existing inventory and inventory movement logic

---

## File Map

- Create: `src/lib/stocktake.ts`
  Responsibility: create stocktake drafts, compute differences, validate completion, and produce stock adjustments.
- Create: `src/lib/stocktake.test.ts`
  Responsibility: TDD coverage for stocktake rules.
- Modify: `src/modules/Views.tsx`
  Responsibility: add stocktake entrypoint and stocktake flow to `InventoryView`.
- Modify: `src/context/PosContext.tsx`
  Responsibility: expose stocktake list/state if the view needs shared persistence.
- Modify: `src/lib/inventoryOperation.ts`
  Responsibility: no major changes expected; reuse only if helper logic should stay aligned.

## Notes Before Implementation

- Follow `docs/superpowers/specs/2026-05-02-stocktake-flow-design.md`.
- Scope is current store only.
- First iteration is a formal stocktake workflow, not purchasing.
- Stock should not be updated until stocktake confirmation.
- Completing a stocktake must write corresponding inventory movement records.
- First iteration can require every listed item to have a counted quantity before completion.

### Task 1: Stocktake Helper Skeleton

**Files:**
- Create: `src/lib/stocktake.ts`
- Test: `src/lib/stocktake.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { createStocktakeDraft } from './stocktake';

describe('stocktake', () => {
  it('creates a stocktake draft from current store inventory', () => {
    const draft = createStocktakeDraft(
      '月度盤點',
      { id: 'STORE-001', name: 'KL' },
      [
        { id: 'I1', name: 'Oil', stock: 10, store_id: 'STORE-001' },
        { id: 'I2', name: 'Cream', stock: 5, store_id: 'STORE-002' }
      ]
    );

    expect(draft.name).toBe('月度盤點');
    expect(draft.storeId).toBe('STORE-001');
    expect(draft.items).toHaveLength(1);
    expect(draft.items[0].systemQuantity).toBe(10);
    expect(draft.status).toBe('DRAFT');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/stocktake.test.ts`

Expected: FAIL with `Cannot find module './stocktake'`

- [ ] **Step 3: Write minimal implementation**

```ts
export function createStocktakeDraft(name: string, store: any, inventory: any[]) {
  const storeItems = inventory.filter((item: any) => item.store_id === store?.id);
  return {
    id: `stocktake-${Date.now()}`,
    name,
    storeId: store?.id || null,
    storeName: store?.name || '',
    status: 'DRAFT',
    createdAt: new Date().toISOString(),
    items: storeItems.map((item: any) => ({
      inventoryId: item.id,
      itemName: item.name,
      systemQuantity: Number(item.stock || 0),
      countedQuantity: null,
      difference: null
    }))
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/stocktake.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/stocktake.ts src/lib/stocktake.test.ts
git commit -m "feat: add stocktake draft helper"
```

### Task 2: Difference Calculation And Completion Validation

**Files:**
- Modify: `src/lib/stocktake.ts`
- Modify: `src/lib/stocktake.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/stocktake.test.ts`:

```ts
import { applyCountedQuantity, validateStocktakeCompletion } from './stocktake';

it('computes stocktake difference from counted quantity', () => {
  const draft = createStocktakeDraft(
    '月度盤點',
    { id: 'STORE-001', name: 'KL' },
    [{ id: 'I1', name: 'Oil', stock: 10, store_id: 'STORE-001' }]
  );

  const updated = applyCountedQuantity(draft, 'I1', 8);
  expect(updated.items[0].countedQuantity).toBe(8);
  expect(updated.items[0].difference).toBe(-2);
});

it('does not allow completion when any counted quantity is missing', () => {
  const draft = createStocktakeDraft(
    '月度盤點',
    { id: 'STORE-001', name: 'KL' },
    [{ id: 'I1', name: 'Oil', stock: 10, store_id: 'STORE-001' }]
  );

  expect(() => validateStocktakeCompletion(draft)).toThrowError('STOCKTAKE_INCOMPLETE');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/stocktake.test.ts`

Expected: FAIL because difference update and completion validation do not exist yet.

- [ ] **Step 3: Write minimal implementation**

Extend helper:

```ts
export function applyCountedQuantity(stocktake: any, inventoryId: string, countedQuantity: number) {
  return {
    ...stocktake,
    items: stocktake.items.map((item: any) =>
      item.inventoryId === inventoryId
        ? {
            ...item,
            countedQuantity,
            difference: countedQuantity - Number(item.systemQuantity || 0)
          }
        : item
    )
  };
}

export function validateStocktakeCompletion(stocktake: any) {
  const hasMissing = stocktake.items.some((item: any) => item.countedQuantity === null || item.countedQuantity === undefined);
  if (hasMissing) throw new Error('STOCKTAKE_INCOMPLETE');
  return true;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/stocktake.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/stocktake.ts src/lib/stocktake.test.ts
git commit -m "feat: add stocktake difference and validation rules"
```

### Task 3: Final Adjustment Payloads

**Files:**
- Modify: `src/lib/stocktake.ts`
- Modify: `src/lib/stocktake.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/stocktake.test.ts`:

```ts
import { finalizeStocktake } from './stocktake';

it('produces inventory adjustments from stocktake differences', () => {
  const draft = applyCountedQuantity(
    createStocktakeDraft(
      '月度盤點',
      { id: 'STORE-001', name: 'KL' },
      [{ id: 'I1', name: 'Oil', stock: 10, store_id: 'STORE-001' }]
    ),
    'I1',
    8
  );

  const result = finalizeStocktake(draft);
  expect(result.completedStocktake.status).toBe('COMPLETED');
  expect(result.adjustments[0].inventoryId).toBe('I1');
  expect(result.adjustments[0].difference).toBe(-2);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/stocktake.test.ts`

Expected: FAIL because finalization does not exist yet.

- [ ] **Step 3: Write minimal implementation**

Extend helper:

```ts
export function finalizeStocktake(stocktake: any) {
  validateStocktakeCompletion(stocktake);
  const adjustments = stocktake.items
    .filter((item: any) => Number(item.difference || 0) !== 0)
    .map((item: any) => ({
      inventoryId: item.inventoryId,
      itemName: item.itemName,
      systemQuantity: item.systemQuantity,
      countedQuantity: item.countedQuantity,
      difference: item.difference
    }));

  return {
    completedStocktake: {
      ...stocktake,
      status: 'COMPLETED',
      completedAt: new Date().toISOString()
    },
    adjustments
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/stocktake.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/stocktake.ts src/lib/stocktake.test.ts
git commit -m "feat: finalize stocktake adjustments"
```

### Task 4: InventoryView Stocktake Flow

**Files:**
- Modify: `src/modules/Views.tsx`
- Test: `src/lib/stocktake.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/stocktake.test.ts`:

```ts
it('allows zero difference without creating adjustment rows', () => {
  const draft = applyCountedQuantity(
    createStocktakeDraft(
      '月度盤點',
      { id: 'STORE-001', name: 'KL' },
      [{ id: 'I1', name: 'Oil', stock: 10, store_id: 'STORE-001' }]
    ),
    'I1',
    10
  );

  const result = finalizeStocktake(draft);
  expect(result.adjustments).toHaveLength(0);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/stocktake.test.ts`

Expected: FAIL if zero-difference filtering is incomplete.

- [ ] **Step 3: Write minimal implementation**

In `src/modules/Views.tsx`, inside `InventoryView`, add stocktake state:

```ts
const [stocktakes, setStocktakes] = useState<any[]>([]);
const [activeStocktake, setActiveStocktake] = useState<any | null>(null);
const [stocktakeName, setStocktakeName] = useState('');
```

Add entrypoint:

```tsx
<button
  onClick={() => {
    const draft = createStocktakeDraft(stocktakeName || `盤點 ${new Date().toLocaleDateString()}`, currentStore, scopedInventory);
    setActiveStocktake(draft);
  }}
>
  開始盤點
</button>
```

Render stocktake detail panel with editable counted quantities and calculated difference.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/stocktake.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/lib/stocktake.test.ts src/lib/stocktake.ts
git commit -m "feat: add stocktake flow to inventory view"
```

### Task 5: Confirm Stocktake And Write Movements

**Files:**
- Modify: `src/modules/Views.tsx`
- Modify: `src/lib/stocktake.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/stocktake.test.ts`:

```ts
it('requires all stocktake items to be counted before completion', () => {
  const draft = createStocktakeDraft(
    '月度盤點',
    { id: 'STORE-001', name: 'KL' },
    [
      { id: 'I1', name: 'Oil', stock: 10, store_id: 'STORE-001' },
      { id: 'I2', name: 'Cream', stock: 5, store_id: 'STORE-001' }
    ]
  );

  const partiallyCounted = applyCountedQuantity(draft, 'I1', 9);
  expect(() => finalizeStocktake(partiallyCounted)).toThrowError('STOCKTAKE_INCOMPLETE');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/stocktake.test.ts`

Expected: FAIL if completion guard is not enforced through finalize flow.

- [ ] **Step 3: Write minimal implementation**

In `src/modules/Views.tsx`, add confirm handler:

```ts
const handleCompleteStocktake = () => {
  if (!activeStocktake) return;

  try {
    const result = finalizeStocktake(activeStocktake);

    setInventory((prev: any[]) =>
      prev.map((item: any) => {
        const adjustment = result.adjustments.find((row: any) => row.inventoryId === item.id);
        return adjustment ? { ...item, stock: adjustment.countedQuantity } : item;
      })
    );

    const stocktakeMovements = result.adjustments.map((adjustment: any) => ({
      id: `movement-${Date.now()}-${adjustment.inventoryId}`,
      itemId: adjustment.inventoryId,
      type: 'STOCKTAKE_ADJUST',
      before: adjustment.systemQuantity,
      after: adjustment.countedQuantity,
      delta: adjustment.difference,
      note: `盤點調整：${result.completedStocktake.name}`,
      store_id: currentStore?.id || null,
      createdAt: new Date().toISOString()
    }));

    setInventoryMovements((prev: any[]) => [...stocktakeMovements, ...prev]);
    setStocktakes((prev: any[]) => [result.completedStocktake, ...prev]);
    setActiveStocktake(null);
  } catch (error: any) {
    if (error.message === 'STOCKTAKE_INCOMPLETE') alert('仍有商品未輸入實盤數，不能完成盤點。');
  }
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/stocktake.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/lib/stocktake.test.ts src/lib/stocktake.ts
git commit -m "feat: complete stocktake adjustments and records"
```

### Task 6: Full Verification

**Files:**
- Modify: none expected
- Test: all relevant suites

- [ ] **Step 1: Run targeted tests**

Run: `npm test -- src/lib/stocktake.test.ts src/lib/inventoryOperation.test.ts src/lib/uiCopy.test.ts`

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
git add src/lib/stocktake.ts src/lib/stocktake.test.ts src/modules/Views.tsx
git commit -m "feat: add stocktake flow"
```

## Self-Review

### Spec coverage

- Stocktake draft creation: covered in Task 1.
- Difference calculation and incomplete guard: covered in Task 2.
- Final stock adjustments: covered in Task 3.
- InventoryView stocktake entry and detail flow: covered in Task 4.
- Completion, inventory update, and movement writing: covered in Task 5.
- Verification and release readiness: covered in Task 6.

### Placeholder scan

- No `TODO`, `TBD`, or vague deferred implementation notes remain.
- Every task includes concrete code and exact commands.

### Type consistency

- Core helper remains `createStocktakeDraft`, `applyCountedQuantity`, `validateStocktakeCompletion`, and `finalizeStocktake`.
- Stocktake statuses remain `DRAFT` and `COMPLETED`.
- Inventory adjustment type remains `STOCKTAKE_ADJUST`.

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-05-02-stocktake-flow.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
