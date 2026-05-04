# Inventory Purchase Commercial Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Polish the inventory, stocktake, purchase receiving, and restock workflow into a clearer commercial-grade back-office workspace without changing the existing data model or core transaction rules.

**Architecture:** Keep the current helper functions as the single source of truth for inventory, stocktake, purchase, and restock rules. Add only targeted helper-level summary support where needed, then improve `InventoryView` so users can clearly see before/after stock, stocktake completion state, purchase status, receiving detail, and restock actions in one coherent flow.

**Tech Stack:** React, TypeScript, existing helper modules, Vitest, local state/localStorage-backed app state

---

## File Structure

- Modify: `src/lib/inventoryOperation.test.ts`
  - Responsibility: cover before/after readable summary for operation results
- Modify: `src/lib/stocktake.test.ts`
  - Responsibility: cover stocktake progress and difference summary
- Modify: `src/lib/purchaseReceiving.test.ts`
  - Responsibility: cover readable receipt summary and active line counts
- Modify: `src/lib/restockAlert.test.ts`
  - Responsibility: cover restock summary text and selection safeguards
- Modify: `src/modules/Views.tsx`
  - Responsibility: polish `InventoryView` UI, summaries, labels, and action flow

### Task 1: Add Failing Tests For Readable Back-Office Summaries

**Files:**
- Modify: `src/lib/inventoryOperation.test.ts`
- Modify: `src/lib/stocktake.test.ts`
- Modify: `src/lib/purchaseReceiving.test.ts`
- Modify: `src/lib/restockAlert.test.ts`

- [ ] **Step 1: Add inventory operation summary expectation**

Append to `src/lib/inventoryOperation.test.ts`:

```ts
it('returns before and after stock values for readable operation summaries', () => {
  const result = applyInventoryOperation(
    { id: 'I1', name: 'Oil', stock: 9, store_id: 'STORE-001' },
    { type: 'OUT', quantity: 4, note: 'Cabin usage' }
  );

  expect(result.before).toBe(9);
  expect(result.after).toBe(5);
});
```

- [ ] **Step 2: Add stocktake completion progress expectations**

Append to `src/lib/stocktake.test.ts`:

```ts
it('tracks counted and pending item counts for stocktake progress', () => {
  const draft = createStocktakeDraft(
    '月度盤點',
    { id: 'STORE-001', name: 'KL' },
    [
      { id: 'I1', name: 'Oil', stock: 10, store_id: 'STORE-001' },
      { id: 'I2', name: 'Cream', stock: 5, store_id: 'STORE-001' }
    ]
  );

  const updated = applyCountedQuantity(draft, 'I1', 10);
  expect(updated.summary.countedCount).toBe(1);
  expect(updated.summary.pendingCount).toBe(1);
});
```

- [ ] **Step 3: Add purchase receipt active summary expectation**

Append to `src/lib/purchaseReceiving.test.ts`:

```ts
it('returns receipt summary for active received lines and total quantity', () => {
  const order = createPurchaseOrder(
    {
      supplier: { id: 'SUP-1', name: 'Aroma Supply' },
      items: [
        { inventoryId: 'I1', itemName: 'Oil', sku: 'OIL-001', orderedQuantity: 12 },
        { inventoryId: 'I2', itemName: 'Cream', sku: 'CRM-001', orderedQuantity: 5 }
      ]
    },
    { id: 'STORE-001', name: 'KL' },
    { id: 'U1', name: 'Manager' }
  );

  const result = applyPurchaseReceipt(
    order,
    [
      { inventoryId: 'I1', receivedThisTime: 4 },
      { inventoryId: 'I2', receivedThisTime: 0 }
    ],
    { id: 'STORE-001', name: 'KL' },
    { id: 'U1', name: 'Manager' }
  );

  expect(result.receipt.summary.activeLineCount).toBe(1);
  expect(result.receipt.summary.totalReceivedQuantity).toBe(4);
});
```

- [ ] **Step 4: Add restock summary guard expectation**

Append to `src/lib/restockAlert.test.ts`:

```ts
it('keeps selected quantity non-negative when building purchase drafts', () => {
  const draft = createRestockPurchaseDraft([
    {
      inventoryId: 'I1',
      itemName: 'Oil',
      sku: 'OIL-001',
      recommendedQuantity: 10,
      selectedQuantity: 0
    }
  ]);

  expect(draft.lines[0].orderedQuantity).toBe(0);
});
```

- [ ] **Step 5: Run tests to verify they fail for the right reasons**

Run:

```bash
npm test -- src/lib/inventoryOperation.test.ts src/lib/stocktake.test.ts src/lib/purchaseReceiving.test.ts src/lib/restockAlert.test.ts
```

Expected:

- FAIL because the new readable summary fields do not exist yet

### Task 2: Implement Minimal Helper-Level Summary Support

**Files:**
- Modify: `src/lib/stocktake.ts`
- Modify: `src/lib/purchaseReceiving.ts`
- Modify: `src/lib/inventoryOperation.ts` (if needed)
- Modify: `src/lib/restockAlert.ts` (only if needed for non-negative behavior)

- [ ] **Step 1: Add before/after fields to inventory operation result if missing**

Update `src/lib/inventoryOperation.ts` so the returned object includes:

```ts
before: beforeStock,
after: afterStock,
```

without changing existing `nextItem`, `movementType`, or `delta`.

- [ ] **Step 2: Add stocktake progress summary**

Update `src/lib/stocktake.ts` so both draft creation and counted updates include:

```ts
summary: {
  countedCount,
  pendingCount,
  differenceCount
}
```

Use:

```ts
const countedCount = items.filter((item: any) => item.countedQuantity !== null && item.countedQuantity !== undefined).length;
const pendingCount = items.length - countedCount;
const differenceCount = items.filter((item: any) => Number(item.difference || 0) !== 0).length;
```

- [ ] **Step 3: Add purchase receipt summary**

Update `src/lib/purchaseReceiving.ts` so `receipt` includes:

```ts
summary: {
  activeLineCount,
  totalReceivedQuantity
}
```

computed from `lines` where `receivedThisTime > 0`.

- [ ] **Step 4: Keep restock draft behavior explicit**

Ensure `src/lib/restockAlert.ts` uses:

```ts
orderedQuantity: Math.max(Number(row.selectedQuantity ?? row.recommendedQuantity ?? 0), 0)
```

so the quantity is always non-negative.

- [ ] **Step 5: Re-run tests to verify they pass**

Run:

```bash
npm test -- src/lib/inventoryOperation.test.ts src/lib/stocktake.test.ts src/lib/purchaseReceiving.test.ts src/lib/restockAlert.test.ts
```

Expected:

- PASS

### Task 3: Polish InventoryView Summaries And Wording

**Files:**
- Modify: `src/modules/Views.tsx`

- [ ] **Step 1: Improve inventory operation modal readability**

In the operation modal section, add a projected result card using current stock and quantity:

```tsx
const projectedStock =
  operationModal.type === 'IN'
    ? Number(operationModal.item.stock || 0) + Number(operationQuantity || 0)
    : Number(operationModal.item.stock || 0) - Number(operationQuantity || 0);
```

Render:

```tsx
<div className="p-4 bg-emerald-50 rounded-2xl">
  <div className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-2">變動後庫存</div>
  <div className="text-2xl font-black text-emerald-700">{projectedStock}</div>
</div>
```

- [ ] **Step 2: Strengthen stocktake cards**

In the stocktake section, show:

- 已盤點 `summary.countedCount`
- 未盤點 `summary.pendingCount`
- 差異項 `summary.differenceCount`

using inline status tags. If `pendingCount > 0`, use amber styling; if `differenceCount > 0`, use rose styling.

- [ ] **Step 3: Strengthen purchase order cards**

In the recent purchase order cards, keep the existing totals and add:

- `待收 {ordered - received}`
- clearer Chinese status copy:
  - `OPEN` -> `待收貨`
  - `PARTIAL` -> `部分到貨`
  - `RECEIVED` -> `已收完`

- [ ] **Step 4: Strengthen receipt cards**

Use `receipt.summary.activeLineCount` and `receipt.summary.totalReceivedQuantity` if present.
Also add:

- `收貨人`
- `收貨時間`
- clearer supplier / purchase order labeling

- [ ] **Step 5: Strengthen restock and recent movement copy**

In the restock cards and recent movement cards:

- show severity as full readable labels
- keep `before -> after` visible
- keep note visible
- make empty states more operational, for example:
  - `目前沒有低庫存或缺貨商品`
  - `目前沒有收貨紀錄`

### Task 4: Polish Action Flow In InventoryView

**Files:**
- Modify: `src/modules/Views.tsx`

- [ ] **Step 1: Improve purchase line editor readability**

In the purchase modal rows, add helper text below each selected item to show:

- current stock
- alert level

using the selected inventory item from `scopedInventory`.

- [ ] **Step 2: Improve receiving modal readability**

In the receipt modal, add a compact summary row above the items showing:

- 採購單號
- 供應商
- 待收商品數

and rename the item columns visually to:

- 採購
- 已收
- 本次收貨
- 待收

- [ ] **Step 3: Improve stocktake completion confirmation**

Before finalizing stocktake, if `pendingCount > 0`, block with the existing helper rule.
If all items are counted, show a confirmation prompt summarizing:

- 已盤點數
- 差異項數

before completing.

- [ ] **Step 4: Improve restock draft flow**

When creating a restock purchase draft:

- show selected item count
- show total selected quantity
- if nothing is selected, keep the existing block and make the user-facing message explicit

- [ ] **Step 5: Keep store scope explicit in all key blocks**

In supplier, purchase, restock, and stocktake blocks, ensure each summary card includes current store context text such as:

```tsx
當前分店：{currentStore?.name || '未選擇'}
```

without duplicating it excessively.

### Task 5: Verify Commercial Polish

**Files:**
- Verify: `src/modules/Views.tsx`
- Verify: `src/lib/inventoryOperation.ts`
- Verify: `src/lib/stocktake.ts`
- Verify: `src/lib/purchaseReceiving.ts`
- Verify: `src/lib/restockAlert.ts`

- [ ] **Step 1: Run focused helper tests**

Run:

```bash
npm test -- src/lib/inventoryOperation.test.ts src/lib/stocktake.test.ts src/lib/purchaseReceiving.test.ts src/lib/restockAlert.test.ts
```

Expected:

- PASS

- [ ] **Step 2: Run lint**

Run:

```bash
npm run lint
```

Expected:

- PASS

- [ ] **Step 3: Run build**

Run:

```bash
npm run build
```

Expected:

- PASS

- [ ] **Step 4: Manual read-through checklist**

Confirm from code that:

- inventory modal shows projected stock
- stocktake cards show counted / pending / difference
- purchase cards show readable statuses and pending quantity
- receipt cards show active line count and total received quantity
- restock creation remains store-scoped and clearer for users

- [ ] **Step 5: Commit**

If git is available:

```bash
git add src/modules/Views.tsx src/lib/inventoryOperation.test.ts src/lib/stocktake.ts src/lib/stocktake.test.ts src/lib/purchaseReceiving.ts src/lib/purchaseReceiving.test.ts src/lib/restockAlert.ts src/lib/restockAlert.test.ts
git commit -m "feat: polish inventory and purchase workspace"
```

Otherwise skip and report the real environment constraint.
