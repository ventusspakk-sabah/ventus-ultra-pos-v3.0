# Restock Alert Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a store-scoped restock alert workflow that calculates alert priorities and recommended quantities, shows a restock summary inside `InventoryView`, and lets staff turn selected alert items into a purchase order draft.

**Architecture:** Add a focused `restockAlert` helper to derive alert severity, recommended restock quantity, summary totals, and sorted lists from existing inventory rows. Then integrate the derived alert data into `InventoryView` using local state for selection and quantity overrides, while reusing the existing purchase draft flow so restock decisions can feed directly into the current purchase-order creation modal.

**Tech Stack:** React, TypeScript, Vitest, existing `InventoryView`, existing purchase receiving flow, localStorage-backed front-end state

---

## File Map

- Create: `src/lib/restockAlert.ts`
  Responsibility: compute restock alert rows, severity levels, recommended quantities, sorted alert lists, and purchase-draft payloads.
- Create: `src/lib/restockAlert.test.ts`
  Responsibility: TDD coverage for alert classification, quantity calculation, sorting, and purchase-draft conversion.
- Modify: `src/modules/Views.tsx`
  Responsibility: render restock summary and ranked alert list in `InventoryView`, manage selected alert items, support quantity overrides, and prefill purchase draft from selected alerts.
- Modify: `src/lib/storeKpiHome.ts`
  Responsibility: optionally reuse helper outputs or align the low-stock count semantics if needed so the store-level alert summary remains consistent with the new restock alert rules.
- Modify: `src/lib/storeKpiHome.test.ts`
  Responsibility: regression coverage if KPI alert semantics need adjustment.

## Notes Before Implementation

- Follow `docs/superpowers/specs/2026-05-02-restock-alert-design.md`.
- Keep the feature inside `INVENTORY`; do not create a standalone replenishment page.
- Reuse the existing `purchaseDraft` structure inside `InventoryView`.
- First iteration alert levels are only `緊急`, `注意`, and `觀察`.
- First iteration recommended quantity formula is `max(alertLevel * 2 - stock, 0)`.
- Only current-store inventory items participate in alert calculation.
- First iteration does not block duplicate open purchase orders and does not need duplicate warnings.

### Task 1: Restock Alert Helper Skeleton

**Files:**
- Create: `src/lib/restockAlert.ts`
- Test: `src/lib/restockAlert.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/lib/restockAlert.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { buildRestockAlerts } from './restockAlert';

describe('restockAlert', () => {
  it('marks zero stock as 緊急 with a recommended quantity', () => {
    const result = buildRestockAlerts(
      [{ id: 'I1', name: 'Oil', sku: 'OIL-001', stock: 0, alertLevel: 5, store_id: 'STORE-001' }],
      { id: 'STORE-001' }
    );

    expect(result.alerts).toHaveLength(1);
    expect(result.alerts[0].severity).toBe('緊急');
    expect(result.alerts[0].recommendedQuantity).toBe(10);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/restockAlert.test.ts`

Expected: FAIL with `Cannot find module './restockAlert'`

- [ ] **Step 3: Write minimal implementation**

Create `src/lib/restockAlert.ts`:

```ts
type StoreRef = { id?: string } | null | undefined;

export function buildRestockAlerts(inventory: any[], currentStore: StoreRef) {
  const scopedInventory = inventory.filter(
    (row: any) => !currentStore?.id || row.store_id === currentStore.id
  );

  const alerts = scopedInventory
    .filter((row: any) => Number(row.stock || 0) <= Number(row.alertLevel || 0))
    .map((row: any) => ({
      inventoryId: row.id,
      itemName: row.name,
      sku: row.sku,
      stock: Number(row.stock || 0),
      alertLevel: Number(row.alertLevel || 0),
      severity: Number(row.stock || 0) === 0 ? '緊急' : '注意',
      recommendedQuantity: Math.max(Number(row.alertLevel || 0) * 2 - Number(row.stock || 0), 0)
    }));

  return { alerts };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/restockAlert.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/restockAlert.ts src/lib/restockAlert.test.ts
git commit -m "feat: add restock alert helper skeleton"
```

### Task 2: Severity And Near-Threshold Rules

**Files:**
- Modify: `src/lib/restockAlert.ts`
- Modify: `src/lib/restockAlert.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/restockAlert.test.ts`:

```ts
it('marks low stock as 注意', () => {
  const result = buildRestockAlerts(
    [{ id: 'I1', name: 'Oil', sku: 'OIL-001', stock: 3, alertLevel: 5, store_id: 'STORE-001' }],
    { id: 'STORE-001' }
  );

  expect(result.alerts[0].severity).toBe('注意');
});

it('marks near-threshold stock as 觀察', () => {
  const result = buildRestockAlerts(
    [{ id: 'I1', name: 'Oil', sku: 'OIL-001', stock: 7, alertLevel: 5, store_id: 'STORE-001' }],
    { id: 'STORE-001' }
  );

  expect(result.alerts[0].severity).toBe('觀察');
});

it('excludes healthy stock from the alert list', () => {
  const result = buildRestockAlerts(
    [{ id: 'I1', name: 'Oil', sku: 'OIL-001', stock: 9, alertLevel: 5, store_id: 'STORE-001' }],
    { id: 'STORE-001' }
  );

  expect(result.alerts).toHaveLength(0);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/restockAlert.test.ts`

Expected: FAIL because `觀察` and healthy-stock exclusion do not exist yet.

- [ ] **Step 3: Write minimal implementation**

Update `src/lib/restockAlert.ts`:

```ts
type RestockSeverity = '緊急' | '注意' | '觀察';

function getSeverity(stock: number, alertLevel: number): RestockSeverity | null {
  if (stock === 0) return '緊急';
  if (stock <= alertLevel) return '注意';
  if (stock <= alertLevel + 2) return '觀察';
  return null;
}

export function buildRestockAlerts(inventory: any[], currentStore: StoreRef) {
  const scopedInventory = inventory.filter(
    (row: any) => !currentStore?.id || row.store_id === currentStore.id
  );

  const alerts = scopedInventory
    .map((row: any) => {
      const stock = Number(row.stock || 0);
      const alertLevel = Number(row.alertLevel || 0);
      const severity = getSeverity(stock, alertLevel);
      if (!severity) return null;

      return {
        inventoryId: row.id,
        itemName: row.name,
        sku: row.sku,
        stock,
        alertLevel,
        severity,
        recommendedQuantity: Math.max(alertLevel * 2 - stock, 0)
      };
    })
    .filter(Boolean);

  return { alerts };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/restockAlert.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/restockAlert.ts src/lib/restockAlert.test.ts
git commit -m "feat: add restock severity rules"
```

### Task 3: Sorting And Summary Totals

**Files:**
- Modify: `src/lib/restockAlert.ts`
- Modify: `src/lib/restockAlert.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/restockAlert.test.ts`:

```ts
it('sorts alerts by severity and then by lower stock first', () => {
  const result = buildRestockAlerts(
    [
      { id: 'I1', name: 'Oil', sku: 'OIL-001', stock: 3, alertLevel: 5, store_id: 'STORE-001' },
      { id: 'I2', name: 'Cream', sku: 'CRM-001', stock: 0, alertLevel: 5, store_id: 'STORE-001' },
      { id: 'I3', name: 'Mask', sku: 'MSK-001', stock: 6, alertLevel: 5, store_id: 'STORE-001' }
    ],
    { id: 'STORE-001' }
  );

  expect(result.alerts.map((row: any) => row.inventoryId)).toEqual(['I2', 'I1', 'I3']);
});

it('builds summary counts and total recommended quantity', () => {
  const result = buildRestockAlerts(
    [
      { id: 'I1', name: 'Oil', sku: 'OIL-001', stock: 0, alertLevel: 5, store_id: 'STORE-001' },
      { id: 'I2', name: 'Cream', sku: 'CRM-001', stock: 3, alertLevel: 5, store_id: 'STORE-001' },
      { id: 'I3', name: 'Mask', sku: 'MSK-001', stock: 6, alertLevel: 5, store_id: 'STORE-001' }
    ],
    { id: 'STORE-001' }
  );

  expect(result.summary.urgentCount).toBe(1);
  expect(result.summary.warningCount).toBe(1);
  expect(result.summary.watchCount).toBe(1);
  expect(result.summary.totalRecommendedQuantity).toBe(16);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/restockAlert.test.ts`

Expected: FAIL because sorting and summary data do not exist yet.

- [ ] **Step 3: Write minimal implementation**

Update `src/lib/restockAlert.ts`:

```ts
const severityRank: Record<RestockSeverity, number> = {
  緊急: 0,
  注意: 1,
  觀察: 2
};

export function buildRestockAlerts(inventory: any[], currentStore: StoreRef) {
  const scopedInventory = inventory.filter(
    (row: any) => !currentStore?.id || row.store_id === currentStore.id
  );

  const alerts = scopedInventory
    .map((row: any) => {
      const stock = Number(row.stock || 0);
      const alertLevel = Number(row.alertLevel || 0);
      const severity = getSeverity(stock, alertLevel);
      if (!severity) return null;

      return {
        inventoryId: row.id,
        itemName: row.name,
        sku: row.sku,
        stock,
        alertLevel,
        severity,
        recommendedQuantity: Math.max(alertLevel * 2 - stock, 0)
      };
    })
    .filter(Boolean)
    .sort((a: any, b: any) => {
      const severityDiff = severityRank[a.severity] - severityRank[b.severity];
      if (severityDiff !== 0) return severityDiff;
      return Number(a.stock || 0) - Number(b.stock || 0);
    });

  return {
    alerts,
    summary: {
      urgentCount: alerts.filter((row: any) => row.severity === '緊急').length,
      warningCount: alerts.filter((row: any) => row.severity === '注意').length,
      watchCount: alerts.filter((row: any) => row.severity === '觀察').length,
      totalRecommendedQuantity: alerts.reduce(
        (sum: number, row: any) => sum + Number(row.recommendedQuantity || 0),
        0
      )
    }
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/restockAlert.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/restockAlert.ts src/lib/restockAlert.test.ts
git commit -m "feat: add restock summaries and sorting"
```

### Task 4: Build Purchase Draft Payloads From Alerts

**Files:**
- Modify: `src/lib/restockAlert.ts`
- Modify: `src/lib/restockAlert.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/restockAlert.test.ts`:

```ts
import { createRestockPurchaseDraft } from './restockAlert';

it('converts one alert into a purchase draft line', () => {
  const draft = createRestockPurchaseDraft([
    {
      inventoryId: 'I1',
      itemName: 'Oil',
      sku: 'OIL-001',
      recommendedQuantity: 10
    }
  ]);

  expect(draft.lines).toEqual([{ inventoryId: 'I1', orderedQuantity: 10 }]);
});

it('blocks draft creation when nothing is selected', () => {
  expect(() => createRestockPurchaseDraft([])).toThrowError('RESTOCK_SELECTION_REQUIRED');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/restockAlert.test.ts`

Expected: FAIL because purchase-draft conversion does not exist yet.

- [ ] **Step 3: Write minimal implementation**

Update `src/lib/restockAlert.ts`:

```ts
export function createRestockPurchaseDraft(selectedAlerts: any[]) {
  if (!selectedAlerts.length) {
    throw new Error('RESTOCK_SELECTION_REQUIRED');
  }

  return {
    supplierId: '',
    note: '補貨預警帶入',
    lines: selectedAlerts.map((row: any) => ({
      inventoryId: row.inventoryId,
      orderedQuantity: Number(row.recommendedQuantity || 0)
    }))
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/restockAlert.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/restockAlert.ts src/lib/restockAlert.test.ts
git commit -m "feat: add restock purchase draft conversion"
```

### Task 5: InventoryView Restock Summary And Ranked List

**Files:**
- Modify: `src/modules/Views.tsx`
- Test: `src/lib/restockAlert.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/restockAlert.test.ts`:

```ts
it('supports quantity overrides before building a purchase draft', () => {
  const draft = createRestockPurchaseDraft([
    {
      inventoryId: 'I1',
      itemName: 'Oil',
      sku: 'OIL-001',
      recommendedQuantity: 10,
      selectedQuantity: 8
    }
  ]);

  expect(draft.lines[0].orderedQuantity).toBe(8);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/restockAlert.test.ts`

Expected: FAIL because quantity overrides are not respected yet.

- [ ] **Step 3: Write minimal implementation**

Update `src/lib/restockAlert.ts`:

```ts
export function createRestockPurchaseDraft(selectedAlerts: any[]) {
  if (!selectedAlerts.length) {
    throw new Error('RESTOCK_SELECTION_REQUIRED');
  }

  return {
    supplierId: '',
    note: '補貨預警帶入',
    lines: selectedAlerts.map((row: any) => ({
      inventoryId: row.inventoryId,
      orderedQuantity: Number(row.selectedQuantity ?? row.recommendedQuantity ?? 0)
    }))
  };
}
```

In `src/modules/Views.tsx`, import helper:

```ts
import { buildRestockAlerts, createRestockPurchaseDraft } from '../lib/restockAlert';
```

Inside `InventoryView`, add state:

```ts
const [selectedRestockItems, setSelectedRestockItems] = useState<Record<string, number>>({});
const restockData = buildRestockAlerts(scopedInventory, currentStore);
```

Add handlers:

```ts
const toggleRestockSelection = (alert: any) => {
  setSelectedRestockItems((prev: any) => {
    if (prev[alert.inventoryId]) {
      const next = { ...prev };
      delete next[alert.inventoryId];
      return next;
    }
    return { ...prev, [alert.inventoryId]: alert.recommendedQuantity };
  });
};

const updateRestockQuantity = (inventoryId: string, value: string) => {
  setSelectedRestockItems((prev: any) => ({
    ...prev,
    [inventoryId]: Math.max(Number(value || 0), 0)
  }));
};
```

Render inside `InventoryView`:

- summary cards for `urgentCount`, `warningCount`, `watchCount`, `totalRecommendedQuantity`
- ranked alert list
- checkbox/select control
- editable quantity input

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/restockAlert.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/restockAlert.ts src/lib/restockAlert.test.ts src/modules/Views.tsx
git commit -m "feat: add restock alert dashboard"
```

### Task 6: Connect Restock Alerts To Purchase Draft Flow

**Files:**
- Modify: `src/modules/Views.tsx`
- Modify: `src/lib/restockAlert.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/restockAlert.test.ts`:

```ts
it('creates a batch purchase draft from multiple selected alerts', () => {
  const draft = createRestockPurchaseDraft([
    {
      inventoryId: 'I1',
      itemName: 'Oil',
      sku: 'OIL-001',
      recommendedQuantity: 10,
      selectedQuantity: 8
    },
    {
      inventoryId: 'I2',
      itemName: 'Cream',
      sku: 'CRM-001',
      recommendedQuantity: 6,
      selectedQuantity: 6
    }
  ]);

  expect(draft.lines).toEqual([
    { inventoryId: 'I1', orderedQuantity: 8 },
    { inventoryId: 'I2', orderedQuantity: 6 }
  ]);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/restockAlert.test.ts`

Expected: PASS or FAIL depending on Task 5. If already passing, treat this as regression coverage before integration.

- [ ] **Step 3: Write minimal implementation**

In `src/modules/Views.tsx`, add handlers:

```ts
const handleStartRestockPurchase = (alerts: any[]) => {
  try {
    const draft = createRestockPurchaseDraft(alerts);
    setPurchaseDraft(draft);
    setShowPurchaseModal(true);
  } catch (error: any) {
    if (error.message === 'RESTOCK_SELECTION_REQUIRED') {
      alert('請先選擇至少一項補貨商品。');
    }
  }
};

const selectedAlertRows = restockData.alerts
  .filter((row: any) => selectedRestockItems[row.inventoryId] !== undefined)
  .map((row: any) => ({
    ...row,
    selectedQuantity: selectedRestockItems[row.inventoryId]
  }));
```

Add UI actions:

```tsx
<button
  onClick={() => handleStartRestockPurchase(selectedAlertRows)}
  className="px-4 py-3 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest"
>
  建立補貨採購
</button>
```

For single-row quick action:

```tsx
<button
  onClick={() =>
    handleStartRestockPurchase([
      {
        ...alert,
        selectedQuantity: selectedRestockItems[alert.inventoryId] ?? alert.recommendedQuantity
      }
    ])
  }
  className="px-3 py-2 rounded-xl bg-sky-50 text-sky-600 text-[10px] font-black uppercase tracking-widest"
>
  補貨採購
</button>
```

After successful purchase-order creation, clear selection:

```ts
setSelectedRestockItems({});
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/restockAlert.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/restockAlert.ts src/lib/restockAlert.test.ts src/modules/Views.tsx
git commit -m "feat: connect restock alerts to purchase drafts"
```

### Task 7: Full Verification

**Files:**
- Modify: none expected
- Test: all relevant suites

- [ ] **Step 1: Run targeted tests**

Run: `npm test -- src/lib/restockAlert.test.ts src/lib/purchaseReceiving.test.ts src/lib/stocktake.test.ts`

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
git add src/lib/restockAlert.ts src/lib/restockAlert.test.ts src/modules/Views.tsx
git commit -m "feat: add restock alert workflow"
```

## Self-Review

### Spec coverage

- Alert severity and near-threshold rules: covered in Tasks 1 and 2.
- Recommended quantity calculation: covered in Tasks 1, 2, and 3.
- Ranked alert list and summary metrics: covered in Tasks 3 and 5.
- Single-item and batch purchase-draft conversion: covered in Tasks 4 and 6.
- Empty selection guard: covered in Task 4 and Task 6.
- Integration with existing purchase flow: covered in Tasks 5 and 6.
- Full verification: covered in Task 7.

### Placeholder scan

- No `TODO`, `TBD`, or deferred implementation placeholders remain.
- Every task includes explicit code and exact commands.

### Type consistency

- Helper functions remain `buildRestockAlerts` and `createRestockPurchaseDraft`.
- Severity values remain `緊急`, `注意`, and `觀察`.
- Recommended quantity rule remains `max(alertLevel * 2 - stock, 0)`.
- Purchase draft lines remain `{ inventoryId, orderedQuantity }`.

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-05-02-restock-alert.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
