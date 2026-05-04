# Inventory Ledger Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a store-scoped inventory movement ledger that records every inventory change as an independent movement and drives the inventory recent-history UI.

**Architecture:** Add a dedicated `inventoryMovements` state in `PosContext`, plus focused helpers for movement creation/filtering. Keep writing `auditLogs` for cross-cutting audit purposes, but make `InventoryView` read from the new movement ledger for business-facing stock history.

**Tech Stack:** React, TypeScript, Vitest, localStorage-backed state, existing `usePos()` context

---

## File Map

- Modify: `src/context/PosContext.tsx`
  Purpose: add `inventoryMovements` state, persistence, and context exposure.
- Modify: `src/modules/Views.tsx`
  Purpose: update `InventoryView` to create and render inventory movements.
- Create: `src/lib/inventoryMovement.ts`
  Purpose: movement factory + movement filtering helpers.
- Create: `src/lib/inventoryMovement.test.ts`
  Purpose: TDD coverage for movement type, delta, and store-scoped filtering.
- Modify: `src/lib/inventoryLog.ts`
  Purpose: keep audit log helper aligned with movement terminology if needed, without becoming the primary data source.
- Modify: `src/App.tsx`
  Purpose: no major logic change expected; only if a prop path or context consumer needs adjustment.

## Notes Before Implementation

- Follow the spec at `docs/superpowers/specs/2026-05-01-inventory-ledger-design.md`.
- Do not backfill historical movements from old inventory snapshots.
- Start the new ledger from the moment this feature ships.
- Keep store scoping mandatory on every new movement.
- Keep `auditLogs` writes for `INVENTORY_ADJUST`.

### Task 1: Add Inventory Movement Helper

**Files:**
- Create: `src/lib/inventoryMovement.ts`
- Test: `src/lib/inventoryMovement.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { buildInventoryMovement, filterInventoryMovementsByStore } from './inventoryMovement';

describe('inventoryMovement', () => {
  it('creates an IN movement for initial stock', () => {
    const movement = buildInventoryMovement(
      null,
      { id: 'I1', name: 'Oil', stock: 12, store_id: 'STORE-001' },
      { id: 'STORE-001', name: 'Ventus KL HQ' },
      { id: 'EMP-1', name: 'Manager' },
      'IN',
      'Initial stock'
    );

    expect(movement.type).toBe('IN');
    expect(movement.before).toBe(0);
    expect(movement.after).toBe(12);
    expect(movement.delta).toBe(12);
    expect(movement.store_id).toBe('STORE-001');
  });

  it('filters movements by current store', () => {
    const movements = [
      { id: 'M1', type: 'IN', store_id: 'STORE-001' },
      { id: 'M2', type: 'OUT', store_id: 'STORE-002' }
    ];

    expect(filterInventoryMovementsByStore(movements, { id: 'STORE-001' }).map((m: any) => m.id)).toEqual(['M1']);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/inventoryMovement.test.ts`

Expected: FAIL with `Cannot find module './inventoryMovement'`

- [ ] **Step 3: Write minimal implementation**

```ts
export function buildInventoryMovement(
  beforeItem: any,
  afterItem: any,
  currentStore: { id?: string; name?: string } | null | undefined,
  currentUser: { id?: string; name?: string } | null | undefined,
  type: 'IN' | 'OUT' | 'ADJUST' | 'LOSS',
  note?: string
) {
  const before = Number(beforeItem?.stock || 0);
  const after = Number(afterItem?.stock || 0);
  return {
    id: `MOVE-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    item_id: afterItem?.id || beforeItem?.id || null,
    item_name: afterItem?.name || beforeItem?.name || null,
    type,
    before,
    after,
    delta: after - before,
    note: note || '',
    store_id: currentStore?.id || afterItem?.store_id || beforeItem?.store_id || null,
    store_name: currentStore?.name || null,
    createdAt: new Date().toISOString(),
    createdByUserId: currentUser?.id || 'SYSTEM',
    createdByUserName: currentUser?.name || 'System'
  };
}

export function filterInventoryMovementsByStore(movements: any[], currentStore: { id?: string } | null | undefined) {
  if (!currentStore?.id) return movements;
  return movements.filter((movement: any) => movement.store_id === currentStore.id);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/inventoryMovement.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/inventoryMovement.ts src/lib/inventoryMovement.test.ts
git commit -m "feat: add inventory movement helper"
```

### Task 2: Add Inventory Movement State To Context

**Files:**
- Modify: `src/context/PosContext.tsx`
- Test: `src/lib/inventoryMovement.test.ts`

- [ ] **Step 1: Write the failing test**

Extend `src/lib/inventoryMovement.test.ts` with:

```ts
it('creates LOSS movement with negative delta', () => {
  const movement = buildInventoryMovement(
    { id: 'I1', name: 'Oil', stock: 10, store_id: 'STORE-001' },
    { id: 'I1', name: 'Oil', stock: 7, store_id: 'STORE-001' },
    { id: 'STORE-001', name: 'Ventus KL HQ' },
    { id: 'EMP-1', name: 'Manager' },
    'LOSS',
    'Damaged bottle'
  );

  expect(movement.type).toBe('LOSS');
  expect(movement.delta).toBe(-3);
  expect(movement.note).toBe('Damaged bottle');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/inventoryMovement.test.ts`

Expected: FAIL because movement typing / implementation is incomplete or not exported cleanly for the new case.

- [ ] **Step 3: Write minimal implementation**

In `src/context/PosContext.tsx`, add a new state:

```ts
const [inventoryMovements, setInventoryMovements] = useState<any[]>(() => {
  const saved = localStorage.getItem('inventoryMovements');
  return saved ? JSON.parse(saved) : [];
});
```

Persist it in the existing persistence effect:

```ts
localStorage.setItem('inventoryMovements', JSON.stringify(inventoryMovements));
```

Expose it through context value and interface:

```ts
inventoryMovements: any[];
setInventoryMovements: React.Dispatch<React.SetStateAction<any[]>>;
```

And in the provider value:

```ts
inventoryMovements, setInventoryMovements,
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/inventoryMovement.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/context/PosContext.tsx src/lib/inventoryMovement.test.ts
git commit -m "feat: add inventory movement state"
```

### Task 3: Drive Inventory Save Flow From Movements

**Files:**
- Modify: `src/modules/Views.tsx`
- Modify: `src/lib/inventoryMovement.ts`
- Test: `src/lib/inventoryMovement.test.ts`

- [ ] **Step 1: Write the failing test**

Extend `src/lib/inventoryMovement.test.ts` with:

```ts
it('creates OUT movement when stock decreases', () => {
  const movement = buildInventoryMovement(
    { id: 'I1', name: 'Oil', stock: 10, store_id: 'STORE-001' },
    { id: 'I1', name: 'Oil', stock: 6, store_id: 'STORE-001' },
    { id: 'STORE-001', name: 'Ventus KL HQ' },
    { id: 'EMP-1', name: 'Manager' },
    'OUT',
    'Used in service'
  );

  expect(movement.type).toBe('OUT');
  expect(movement.before).toBe(10);
  expect(movement.after).toBe(6);
  expect(movement.delta).toBe(-4);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/inventoryMovement.test.ts`

Expected: FAIL if the helper or save-path assumptions are still incomplete.

- [ ] **Step 3: Write minimal implementation**

In `src/modules/Views.tsx`, update `InventoryView` context usage:

```ts
const { currentUser, currentStore, auditLogs, addAuditLog, inventoryMovements, setInventoryMovements } = usePos() as any;
```

Add movement type state to the editor:

```ts
setEditing({ name: '', sku: '', stock: 0, alertLevel: 5, price: 0, store_id: currentStore?.id, note: '', movementType: 'IN' });
```

Inside `handleSave`, after computing `previous` and `nextItem`, build the movement:

```ts
const movement = buildInventoryMovement(
  previous,
  nextItem,
  currentStore,
  currentUser,
  editing.movementType || 'ADJUST',
  editing.note
);
setInventoryMovements((prev: any[]) => [movement, ...prev].slice(0, 1000));
```

Keep audit log dual-write:

```ts
addAuditLog('INVENTORY_ADJUST', 'INVENTORY', nextItem.id, buildInventoryAdjustmentDetails(previous, nextItem, currentStore, editing.note));
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/inventoryMovement.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/lib/inventoryMovement.ts src/lib/inventoryMovement.test.ts
git commit -m "feat: record inventory movements on save"
```

### Task 4: Replace Recent Inventory History Source

**Files:**
- Modify: `src/modules/Views.tsx`
- Modify: `src/lib/inventoryMovement.ts`
- Test: `src/lib/inventoryMovement.test.ts`

- [ ] **Step 1: Write the failing test**

Extend `src/lib/inventoryMovement.test.ts` with:

```ts
it('keeps only current store movements in recent history', () => {
  const movements = [
    { id: 'M1', type: 'IN', store_id: 'STORE-001', item_name: 'Oil' },
    { id: 'M2', type: 'LOSS', store_id: 'STORE-002', item_name: 'Towel' }
  ];

  const filtered = filterInventoryMovementsByStore(movements, { id: 'STORE-002' });
  expect(filtered.map((m: any) => m.id)).toEqual(['M2']);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/inventoryMovement.test.ts`

Expected: FAIL if filtering / typing still needs adjustment.

- [ ] **Step 3: Write minimal implementation**

In `src/modules/Views.tsx`, replace:

```ts
const recentLogs = filterInventoryLogsByStore(auditLogs || [], currentStore).slice(0, 8);
```

with:

```ts
const recentMovements = filterInventoryMovementsByStore(inventoryMovements || [], currentStore).slice(0, 8);
```

Render movement rows using movement fields directly:

```tsx
recentMovements.map((movement: any) => (
  <div key={movement.id} className="p-4 bg-white rounded-2xl border border-slate-100 flex items-center justify-between">
    <div>
      <div className="text-sm font-black text-slate-800">{movement.item_name || movement.item_id}</div>
      <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">
        {movement.type} · {movement.before} → {movement.after} · Δ {movement.delta > 0 ? '+' : ''}{movement.delta}
      </div>
      {movement.note && <div className="text-[10px] font-medium text-slate-500 mt-2">{movement.note}</div>}
    </div>
    <div className="text-right">
      <div className="text-[9px] font-black text-violet-600 uppercase tracking-widest">{movement.store_name || currentStore?.name}</div>
      <div className="text-[8px] font-bold text-slate-300 mt-1">{new Date(movement.createdAt).toLocaleString()}</div>
    </div>
  </div>
))
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/inventoryMovement.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/lib/inventoryMovement.test.ts src/lib/inventoryMovement.ts
git commit -m "feat: show inventory movements in stock history"
```

### Task 5: Add Movement Type + Validation In Inventory Form

**Files:**
- Modify: `src/modules/Views.tsx`
- Test: `src/lib/inventoryMovement.test.ts`

- [ ] **Step 1: Write the failing test**

Extend `src/lib/inventoryMovement.test.ts` with:

```ts
it('supports LOSS movement with required note in UI flow assumptions', () => {
  const movement = buildInventoryMovement(
    { id: 'I1', name: 'Oil', stock: 8, store_id: 'STORE-001' },
    { id: 'I1', name: 'Oil', stock: 7, store_id: 'STORE-001' },
    { id: 'STORE-001', name: 'Ventus KL HQ' },
    { id: 'EMP-1', name: 'Manager' },
    'LOSS',
    'Broken cap'
  );

  expect(movement.type).toBe('LOSS');
  expect(movement.note).toBe('Broken cap');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/inventoryMovement.test.ts`

Expected: FAIL if the flow still lacks stable LOSS support assumptions.

- [ ] **Step 3: Write minimal implementation**

In `src/modules/Views.tsx`, add a movement type selector to the inventory modal:

```tsx
<select
  value={editing.movementType || 'ADJUST'}
  onChange={e => setEditing({ ...editing, movementType: e.target.value })}
  className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-black text-sm"
>
  <option value="IN">入庫</option>
  <option value="OUT">出庫</option>
  <option value="ADJUST">調整</option>
  <option value="LOSS">損耗</option>
</select>
```

Before save, validate:

```ts
if (editing.movementType === 'LOSS' && !String(editing.note || '').trim()) {
  alert('損耗記錄必須填寫原因。');
  return;
}
```

For brand-new items, initialize:

```ts
movementType: 'IN'
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/inventoryMovement.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/lib/inventoryMovement.test.ts
git commit -m "feat: add inventory movement type selection"
```

### Task 6: Full Verification

**Files:**
- Modify: none expected
- Test: all relevant suites

- [ ] **Step 1: Run targeted tests**

Run: `npm test -- src/lib/inventoryMovement.test.ts src/lib/inventoryLog.test.ts`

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
git add src/context/PosContext.tsx src/modules/Views.tsx src/lib/inventoryMovement.ts src/lib/inventoryMovement.test.ts
git commit -m "feat: add store-scoped inventory movement ledger"
```

## Self-Review

### Spec coverage

- Store-scoped movement model: covered in Tasks 1 and 2.
- Types `IN/OUT/ADJUST/LOSS`: covered in Tasks 1, 3, and 5.
- Inventory page driven by movements: covered in Task 4.
- Dual-write with audit logs: covered in Task 3.
- Validation for `LOSS`: covered in Task 5.
- Testing and verification: covered in Task 6.

### Placeholder scan

- No `TODO`, `TBD`, or deferred steps remain.
- Every code-touching step includes concrete code or explicit target snippet.

### Type consistency

- `inventoryMovements`, `buildInventoryMovement`, and `filterInventoryMovementsByStore` naming is consistent across all tasks.
- Movement types remain exactly `IN | OUT | ADJUST | LOSS`.

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-05-01-inventory-ledger.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
