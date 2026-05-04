# Inventory Operation Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build practical store-level inventory operations for stock-in, stock-out, and loss, with validation and movement-ledger updates.

**Architecture:** Reuse existing `inventory`, `inventoryMovements`, and `InventoryView` while introducing a focused inventory operation helper that computes safe stock transitions and movement payloads. Keep the first iteration inside the current inventory screen, using lightweight action modals/panels instead of introducing a separate inventory workflow module.

**Tech Stack:** React, TypeScript, Vitest, `PosContext`, existing inventory movement ledger

---

## File Map

- Create: `src/lib/inventoryOperation.ts`
  Responsibility: validate quantities and compute stock transitions for `IN`, `OUT`, and `LOSS`.
- Create: `src/lib/inventoryOperation.test.ts`
  Responsibility: TDD coverage for inventory operation rules.
- Modify: `src/modules/Views.tsx`
  Responsibility: add stock-in / stock-out / loss actions to `InventoryView`.
- Modify: `src/lib/inventoryMovement.ts`
  Responsibility: reuse existing movement builder if small type support cleanup is needed.
- Modify: `src/context/PosContext.tsx`
  Responsibility: no major state change expected, only if operation-related UI state needs persistence.

## Notes Before Implementation

- Follow `docs/superpowers/specs/2026-05-02-inventory-operation-flow-design.md`.
- First iteration is store-operations only, not procurement or stocktaking.
- All operations stay within current store scope.
- Negative resulting stock is blocked.
- `LOSS` requires a note.
- Existing inventory editor remains available; this flow adds explicit operational actions.

### Task 1: Inventory Operation Helper

**Files:**
- Create: `src/lib/inventoryOperation.ts`
- Test: `src/lib/inventoryOperation.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { applyInventoryOperation } from './inventoryOperation';

describe('inventoryOperation', () => {
  it('applies IN operation by increasing stock', () => {
    const result = applyInventoryOperation(
      { id: 'I1', name: 'Oil', stock: 10, store_id: 'STORE-001' },
      { type: 'IN', quantity: 5, note: 'Restock' }
    );

    expect(result.nextItem.stock).toBe(15);
    expect(result.movementType).toBe('IN');
    expect(result.delta).toBe(5);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/inventoryOperation.test.ts`

Expected: FAIL with `Cannot find module './inventoryOperation'`

- [ ] **Step 3: Write minimal implementation**

```ts
export type InventoryOperationType = 'IN' | 'OUT' | 'LOSS';

export function applyInventoryOperation(item: any, operation: { type: InventoryOperationType; quantity: number; note?: string }) {
  const quantity = Number(operation.quantity || 0);
  const currentStock = Number(item?.stock || 0);

  if (quantity <= 0) {
    throw new Error('INVALID_QUANTITY');
  }

  const delta = operation.type === 'IN' ? quantity : -quantity;
  const nextStock = currentStock + delta;

  if (nextStock < 0) {
    throw new Error('NEGATIVE_STOCK');
  }

  return {
    nextItem: {
      ...item,
      stock: nextStock
    },
    movementType: operation.type,
    delta,
    note: operation.note || ''
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/inventoryOperation.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/inventoryOperation.ts src/lib/inventoryOperation.test.ts
git commit -m "feat: add inventory operation helper"
```

### Task 2: Validation Rules For OUT And LOSS

**Files:**
- Modify: `src/lib/inventoryOperation.ts`
- Modify: `src/lib/inventoryOperation.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/inventoryOperation.test.ts`:

```ts
it('blocks OUT operation when resulting stock would be negative', () => {
  expect(() =>
    applyInventoryOperation(
      { id: 'I1', name: 'Oil', stock: 2, store_id: 'STORE-001' },
      { type: 'OUT', quantity: 3, note: 'Usage' }
    )
  ).toThrowError('NEGATIVE_STOCK');
});

it('requires note for LOSS operation', () => {
  expect(() =>
    applyInventoryOperation(
      { id: 'I1', name: 'Oil', stock: 5, store_id: 'STORE-001' },
      { type: 'LOSS', quantity: 1, note: '' }
    )
  ).toThrowError('LOSS_NOTE_REQUIRED');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/inventoryOperation.test.ts`

Expected: FAIL because LOSS note validation is not implemented yet.

- [ ] **Step 3: Write minimal implementation**

Extend helper:

```ts
if (operation.type === 'LOSS' && !String(operation.note || '').trim()) {
  throw new Error('LOSS_NOTE_REQUIRED');
}
```

Ensure `OUT` and `LOSS` both produce negative deltas:

```ts
const delta = operation.type === 'IN' ? quantity : -quantity;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/inventoryOperation.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/inventoryOperation.ts src/lib/inventoryOperation.test.ts
git commit -m "feat: add inventory operation validation"
```

### Task 3: InventoryView Operation State

**Files:**
- Modify: `src/modules/Views.tsx`
- Test: `src/lib/inventoryOperation.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/inventoryOperation.test.ts`:

```ts
it('applies LOSS operation by reducing stock', () => {
  const result = applyInventoryOperation(
    { id: 'I1', name: 'Oil', stock: 8, store_id: 'STORE-001' },
    { type: 'LOSS', quantity: 2, note: 'Broken bottle' }
  );

  expect(result.nextItem.stock).toBe(6);
  expect(result.movementType).toBe('LOSS');
  expect(result.delta).toBe(-2);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/inventoryOperation.test.ts`

Expected: FAIL if LOSS flow is still incomplete.

- [ ] **Step 3: Write minimal implementation**

In `src/modules/Views.tsx`, inside `InventoryView`, add operation UI state:

```ts
const [operationModal, setOperationModal] = useState<null | { type: 'IN' | 'OUT' | 'LOSS'; item: any }>(null);
const [operationQuantity, setOperationQuantity] = useState(1);
const [operationNote, setOperationNote] = useState('');
```

Add action buttons per item:

```tsx
<div className="flex gap-2">
  <button onClick={() => { setOperationModal({ type: 'IN', item }); setOperationQuantity(1); setOperationNote(''); }}>入庫</button>
  <button onClick={() => { setOperationModal({ type: 'OUT', item }); setOperationQuantity(1); setOperationNote(''); }}>出庫</button>
  <button onClick={() => { setOperationModal({ type: 'LOSS', item }); setOperationQuantity(1); setOperationNote(''); }}>損耗</button>
</div>
```

Render a lightweight modal/panel for operation input.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/inventoryOperation.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/lib/inventoryOperation.test.ts
git commit -m "feat: add inventory operation controls"
```

### Task 4: Submit Operations And Write Movements

**Files:**
- Modify: `src/modules/Views.tsx`
- Modify: `src/lib/inventoryOperation.ts`
- Test: `src/lib/inventoryOperation.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/inventoryOperation.test.ts`:

```ts
it('applies OUT operation by reducing stock', () => {
  const result = applyInventoryOperation(
    { id: 'I1', name: 'Oil', stock: 9, store_id: 'STORE-001' },
    { type: 'OUT', quantity: 4, note: 'Cabin usage' }
  );

  expect(result.nextItem.stock).toBe(5);
  expect(result.movementType).toBe('OUT');
  expect(result.delta).toBe(-4);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/inventoryOperation.test.ts`

Expected: FAIL if OUT support still has gaps.

- [ ] **Step 3: Write minimal implementation**

In `src/modules/Views.tsx`, wire submit handler:

```ts
const handleInventoryOperationSubmit = () => {
  if (!operationModal) return;

  try {
    const result = applyInventoryOperation(operationModal.item, {
      type: operationModal.type,
      quantity: operationQuantity,
      note: operationNote
    });

    setInventory((prev: any[]) =>
      prev.map((row: any) => (row.id === operationModal.item.id ? result.nextItem : row))
    );

    const movement = buildInventoryMovement(
      operationModal.item,
      result.nextItem,
      currentStore,
      currentUser,
      result.movementType,
      operationNote
    );

    setInventoryMovements((prev: any[]) => [movement, ...prev].slice(0, 1000));
    addAuditLog('INVENTORY_ADJUST', 'INVENTORY', result.nextItem.id, buildInventoryAdjustmentDetails(operationModal.item, result.nextItem, currentStore, operationNote));
    setOperationModal(null);
  } catch (error: any) {
    if (error.message === 'NEGATIVE_STOCK') alert('庫存不足，不能扣成負數。');
    else if (error.message === 'LOSS_NOTE_REQUIRED') alert('損耗必須填寫原因。');
    else if (error.message === 'INVALID_QUANTITY') alert('數量必須大於 0。');
  }
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/inventoryOperation.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/lib/inventoryOperation.ts src/lib/inventoryOperation.test.ts
git commit -m "feat: submit inventory operations"
```

### Task 5: Recent Operation View Cleanup

**Files:**
- Modify: `src/modules/Views.tsx`
- Modify: `src/lib/inventoryOperation.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/inventoryOperation.test.ts`:

```ts
it('rejects zero quantity operations', () => {
  expect(() =>
    applyInventoryOperation(
      { id: 'I1', name: 'Oil', stock: 5, store_id: 'STORE-001' },
      { type: 'IN', quantity: 0, note: 'Invalid' }
    )
  ).toThrowError('INVALID_QUANTITY');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/inventoryOperation.test.ts`

Expected: FAIL if quantity guard is incomplete.

- [ ] **Step 3: Write minimal implementation**

In `src/modules/Views.tsx`, filter recent movement list to operation types:

```ts
const recentOperationMovements = filterInventoryMovementsByStore(inventoryMovements || [], currentStore)
  .filter((movement: any) => ['IN', 'OUT', 'LOSS'].includes(movement.type))
  .slice(0, 8);
```

Render operation labels with clearer wording:

```tsx
const movementTypeLabel =
  movement.type === 'IN' ? '入庫' : movement.type === 'OUT' ? '出庫' : '損耗';
```

Use `recentOperationMovements` as the data source for “最近異動”.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/inventoryOperation.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/lib/inventoryOperation.test.ts
git commit -m "feat: refine recent inventory operation history"
```

### Task 6: Full Verification

**Files:**
- Modify: none expected
- Test: all relevant suites

- [ ] **Step 1: Run targeted tests**

Run: `npm test -- src/lib/inventoryOperation.test.ts src/lib/inventoryMovement.test.ts src/lib/inventoryLog.test.ts`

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
git add src/lib/inventoryOperation.ts src/lib/inventoryOperation.test.ts src/modules/Views.tsx
git commit -m "feat: add inventory operation flow"
```

## Self-Review

### Spec coverage

- Stock-in, stock-out, loss operations: covered in Tasks 1 through 4.
- Negative stock prevention and loss-note requirement: covered in Task 2.
- Inventory screen operation entrypoints: covered in Task 3.
- Updating stock and movement ledger together: covered in Task 4.
- Recent operation list: covered in Task 5.
- Verification and release readiness: covered in Task 6.

### Placeholder scan

- No `TODO`, `TBD`, or deferred implementation notes remain.
- Every task includes concrete code and exact commands.

### Type consistency

- Operation types remain `IN | OUT | LOSS`.
- Core helper remains `applyInventoryOperation`.
- Inventory ledger writing continues to use `buildInventoryMovement`.

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-05-02-inventory-operation-flow.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
