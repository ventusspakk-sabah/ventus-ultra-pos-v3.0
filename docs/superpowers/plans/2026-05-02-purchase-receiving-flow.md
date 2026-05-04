# Purchase Receiving Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a store-scoped purchase receiving workflow that lets staff manage suppliers, create purchase orders, receive goods in partial batches, and write inventory updates plus `PURCHASE_IN` ledger records.

**Architecture:** Add a focused `purchaseReceiving` helper for supplier creation, purchase-order creation, and receiving rules, then integrate lightweight supplier, purchase-order, and receiving flows directly into `InventoryView` using the same local state and localStorage pattern already used by stocktake. Extend inventory movement typing with a dedicated `PURCHASE_IN` type so purchase receipts remain distinguishable from manual stock-in adjustments.

**Tech Stack:** React, TypeScript, Vitest, existing `InventoryView`, existing inventory movement builder, localStorage-backed front-end state

---

## File Map

- Create: `src/lib/purchaseReceiving.ts`
  Responsibility: supplier creation, purchase order creation, receipt validation, partial receiving, status calculation, and receipt payload generation.
- Create: `src/lib/purchaseReceiving.test.ts`
  Responsibility: TDD coverage for supplier, purchase order, partial receiving, completion, and over-receipt rules.
- Modify: `src/lib/inventoryMovement.ts`
  Responsibility: extend inventory movement typing to support `PURCHASE_IN`.
- Modify: `src/modules/Views.tsx`
  Responsibility: add supplier state, purchase order state, purchase receipt state, UI entry points, receiving flow, recent lists, and localStorage persistence inside `InventoryView`.

## Notes Before Implementation

- Follow `docs/superpowers/specs/2026-05-02-purchase-receiving-flow-design.md`.
- Keep scope inside `INVENTORY`; do not create a separate purchase management page.
- Keep persistence aligned with stocktake: local state + localStorage, no backend expansion.
- Purchase order statuses in this round are only `OPEN`, `PARTIAL`, and `RECEIVED`.
- Receiving is conservative: allow short receipts and partial receipts, block over-receipt.
- Only current-store inventory items may be added to a purchase order.
- Keep role rules aligned with existing `inventory.adjust` capability.

### Task 1: Purchase Helper Skeleton

**Files:**
- Create: `src/lib/purchaseReceiving.ts`
- Test: `src/lib/purchaseReceiving.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/lib/purchaseReceiving.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { createSupplier, createPurchaseOrder } from './purchaseReceiving';

describe('purchaseReceiving', () => {
  it('creates a supplier for the current store', () => {
    const supplier = createSupplier(
      { name: 'Aroma Supply', contactName: 'May', phone: '012-2222222', note: '本地精油供應' },
      { id: 'STORE-001', name: 'KL' }
    );

    expect(supplier.name).toBe('Aroma Supply');
    expect(supplier.storeId).toBe('STORE-001');
    expect(supplier.contactName).toBe('May');
  });

  it('creates an OPEN purchase order with pending quantities', () => {
    const order = createPurchaseOrder(
      {
        supplier: { id: 'SUP-1', name: 'Aroma Supply' },
        note: '每週補貨',
        items: [
          { inventoryId: 'I1', itemName: 'Oil', sku: 'OIL-001', orderedQuantity: 12 }
        ]
      },
      { id: 'STORE-001', name: 'KL' },
      { id: 'U1', name: 'Manager' }
    );

    expect(order.status).toBe('OPEN');
    expect(order.storeId).toBe('STORE-001');
    expect(order.items[0].receivedQuantity).toBe(0);
    expect(order.items[0].pendingQuantity).toBe(12);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/purchaseReceiving.test.ts`

Expected: FAIL with `Cannot find module './purchaseReceiving'`

- [ ] **Step 3: Write minimal implementation**

Create `src/lib/purchaseReceiving.ts`:

```ts
export function createSupplier(input: any, store: any) {
  return {
    id: `supplier-${Date.now()}`,
    name: String(input?.name || '').trim(),
    contactName: String(input?.contactName || '').trim(),
    phone: String(input?.phone || '').trim(),
    note: String(input?.note || '').trim(),
    storeId: store?.id || null,
    storeName: store?.name || '',
    createdAt: new Date().toISOString()
  };
}

export function createPurchaseOrder(input: any, store: any, user: any) {
  return {
    id: `po-${Date.now()}`,
    orderNumber: `PO-${Date.now()}`,
    storeId: store?.id || null,
    storeName: store?.name || '',
    supplierId: input?.supplier?.id || null,
    supplierName: input?.supplier?.name || '',
    status: 'OPEN',
    note: String(input?.note || '').trim(),
    createdAt: new Date().toISOString(),
    createdByUserId: user?.id || 'SYSTEM',
    createdByUserName: user?.name || 'System',
    items: (input?.items || []).map((item: any) => ({
      inventoryId: item.inventoryId,
      itemName: item.itemName,
      sku: item.sku,
      orderedQuantity: Number(item.orderedQuantity || 0),
      receivedQuantity: 0,
      pendingQuantity: Number(item.orderedQuantity || 0)
    }))
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/purchaseReceiving.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/purchaseReceiving.ts src/lib/purchaseReceiving.test.ts
git commit -m "feat: add purchase receiving helper skeleton"
```

### Task 2: Validation And Receiving Rules

**Files:**
- Modify: `src/lib/purchaseReceiving.ts`
- Modify: `src/lib/purchaseReceiving.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/purchaseReceiving.test.ts`:

```ts
import { applyPurchaseReceipt } from './purchaseReceiving';

it('marks an order as PARTIAL when only some quantities are received', () => {
  const order = createPurchaseOrder(
    {
      supplier: { id: 'SUP-1', name: 'Aroma Supply' },
      items: [{ inventoryId: 'I1', itemName: 'Oil', sku: 'OIL-001', orderedQuantity: 12 }]
    },
    { id: 'STORE-001', name: 'KL' },
    { id: 'U1', name: 'Manager' }
  );

  const result = applyPurchaseReceipt(
    order,
    [{ inventoryId: 'I1', receivedThisTime: 5 }],
    { id: 'STORE-001', name: 'KL' },
    { id: 'U1', name: 'Manager' }
  );

  expect(result.updatedOrder.status).toBe('PARTIAL');
  expect(result.updatedOrder.items[0].receivedQuantity).toBe(5);
  expect(result.updatedOrder.items[0].pendingQuantity).toBe(7);
});

it('marks an order as RECEIVED when all quantities arrive', () => {
  const order = createPurchaseOrder(
    {
      supplier: { id: 'SUP-1', name: 'Aroma Supply' },
      items: [{ inventoryId: 'I1', itemName: 'Oil', sku: 'OIL-001', orderedQuantity: 12 }]
    },
    { id: 'STORE-001', name: 'KL' },
    { id: 'U1', name: 'Manager' }
  );

  const result = applyPurchaseReceipt(
    order,
    [{ inventoryId: 'I1', receivedThisTime: 12 }],
    { id: 'STORE-001', name: 'KL' },
    { id: 'U1', name: 'Manager' }
  );

  expect(result.updatedOrder.status).toBe('RECEIVED');
  expect(result.updatedOrder.items[0].pendingQuantity).toBe(0);
});

it('blocks over-receipt', () => {
  const order = createPurchaseOrder(
    {
      supplier: { id: 'SUP-1', name: 'Aroma Supply' },
      items: [{ inventoryId: 'I1', itemName: 'Oil', sku: 'OIL-001', orderedQuantity: 12 }]
    },
    { id: 'STORE-001', name: 'KL' },
    { id: 'U1', name: 'Manager' }
  );

  expect(() =>
    applyPurchaseReceipt(
      order,
      [{ inventoryId: 'I1', receivedThisTime: 13 }],
      { id: 'STORE-001', name: 'KL' },
      { id: 'U1', name: 'Manager' }
    )
  ).toThrowError('OVER_RECEIPT');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/purchaseReceiving.test.ts`

Expected: FAIL because receipt logic does not exist yet.

- [ ] **Step 3: Write minimal implementation**

Extend `src/lib/purchaseReceiving.ts`:

```ts
export function applyPurchaseReceipt(order: any, receiptLines: any[], store: any, user: any) {
  const normalizedLines = receiptLines.map((line: any) => ({
    inventoryId: line.inventoryId,
    receivedThisTime: Number(line.receivedThisTime || 0)
  }));

  if (!normalizedLines.some((line: any) => line.receivedThisTime > 0)) {
    throw new Error('EMPTY_RECEIPT');
  }

  const updatedItems = order.items.map((item: any) => {
    const receiptLine = normalizedLines.find((line: any) => line.inventoryId === item.inventoryId);
    const receivedThisTime = Number(receiptLine?.receivedThisTime || 0);

    if (receivedThisTime < 0) throw new Error('INVALID_RECEIPT_QUANTITY');

    const newReceivedQuantity = Number(item.receivedQuantity || 0) + receivedThisTime;
    if (newReceivedQuantity > Number(item.orderedQuantity || 0)) {
      throw new Error('OVER_RECEIPT');
    }

    return {
      ...item,
      receivedQuantity: newReceivedQuantity,
      pendingQuantity: Number(item.orderedQuantity || 0) - newReceivedQuantity
    };
  });

  const status = updatedItems.every((item: any) => Number(item.pendingQuantity || 0) === 0)
    ? 'RECEIVED'
    : updatedItems.some((item: any) => Number(item.receivedQuantity || 0) > 0)
      ? 'PARTIAL'
      : 'OPEN';

  return {
    updatedOrder: {
      ...order,
      status,
      items: updatedItems
    },
    receipt: {
      id: `receipt-${Date.now()}`,
      purchaseOrderId: order.id,
      storeId: store?.id || null,
      storeName: store?.name || '',
      supplierId: order.supplierId,
      supplierName: order.supplierName,
      receivedAt: new Date().toISOString(),
      receivedByUserId: user?.id || 'SYSTEM',
      receivedByUserName: user?.name || 'System',
      lines: updatedItems.map((item: any) => {
        const receiptLine = normalizedLines.find((line: any) => line.inventoryId === item.inventoryId);
        const receivedThisTime = Number(receiptLine?.receivedThisTime || 0);
        return {
          inventoryId: item.inventoryId,
          itemName: item.itemName,
          orderedQuantity: item.orderedQuantity,
          previousReceivedQuantity: Number(item.receivedQuantity || 0) - receivedThisTime,
          receivedThisTime,
          newReceivedQuantity: item.receivedQuantity,
          differenceToOrder: item.pendingQuantity
        };
      })
    }
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/purchaseReceiving.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/purchaseReceiving.ts src/lib/purchaseReceiving.test.ts
git commit -m "feat: add purchase receipt rules"
```

### Task 3: Guardrails For Suppliers And Orders

**Files:**
- Modify: `src/lib/purchaseReceiving.ts`
- Modify: `src/lib/purchaseReceiving.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/purchaseReceiving.test.ts`:

```ts
it('blocks a supplier without a name', () => {
  expect(() =>
    createSupplier(
      { name: '   ', contactName: 'May', phone: '012-2222222' },
      { id: 'STORE-001', name: 'KL' }
    )
  ).toThrowError('SUPPLIER_NAME_REQUIRED');
});

it('blocks an empty purchase order', () => {
  expect(() =>
    createPurchaseOrder(
      {
        supplier: { id: 'SUP-1', name: 'Aroma Supply' },
        items: []
      },
      { id: 'STORE-001', name: 'KL' },
      { id: 'U1', name: 'Manager' }
    )
  ).toThrowError('PURCHASE_ITEMS_REQUIRED');
});

it('blocks invalid ordered quantities', () => {
  expect(() =>
    createPurchaseOrder(
      {
        supplier: { id: 'SUP-1', name: 'Aroma Supply' },
        items: [{ inventoryId: 'I1', itemName: 'Oil', sku: 'OIL-001', orderedQuantity: 0 }]
      },
      { id: 'STORE-001', name: 'KL' },
      { id: 'U1', name: 'Manager' }
    )
  ).toThrowError('INVALID_ORDER_QUANTITY');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/purchaseReceiving.test.ts`

Expected: FAIL because validation guards are incomplete.

- [ ] **Step 3: Write minimal implementation**

Update `src/lib/purchaseReceiving.ts`:

```ts
export function createSupplier(input: any, store: any) {
  const name = String(input?.name || '').trim();
  if (!name) throw new Error('SUPPLIER_NAME_REQUIRED');

  return {
    id: `supplier-${Date.now()}`,
    name,
    contactName: String(input?.contactName || '').trim(),
    phone: String(input?.phone || '').trim(),
    note: String(input?.note || '').trim(),
    storeId: store?.id || null,
    storeName: store?.name || '',
    createdAt: new Date().toISOString()
  };
}

export function createPurchaseOrder(input: any, store: any, user: any) {
  const items = input?.items || [];
  if (!items.length) throw new Error('PURCHASE_ITEMS_REQUIRED');

  const normalizedItems = items.map((item: any) => {
    const orderedQuantity = Number(item.orderedQuantity || 0);
    if (orderedQuantity <= 0) throw new Error('INVALID_ORDER_QUANTITY');
    return {
      inventoryId: item.inventoryId,
      itemName: item.itemName,
      sku: item.sku,
      orderedQuantity,
      receivedQuantity: 0,
      pendingQuantity: orderedQuantity
    };
  });

  return {
    id: `po-${Date.now()}`,
    orderNumber: `PO-${Date.now()}`,
    storeId: store?.id || null,
    storeName: store?.name || '',
    supplierId: input?.supplier?.id || null,
    supplierName: input?.supplier?.name || '',
    status: 'OPEN',
    note: String(input?.note || '').trim(),
    createdAt: new Date().toISOString(),
    createdByUserId: user?.id || 'SYSTEM',
    createdByUserName: user?.name || 'System',
    items: normalizedItems
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/purchaseReceiving.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/purchaseReceiving.ts src/lib/purchaseReceiving.test.ts
git commit -m "feat: add purchase creation validations"
```

### Task 4: Add `PURCHASE_IN` Movement Type

**Files:**
- Modify: `src/lib/inventoryMovement.ts`
- Test: `src/lib/purchaseReceiving.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/purchaseReceiving.test.ts`:

```ts
import { buildInventoryMovement } from './inventoryMovement';

it('supports PURCHASE_IN movement records', () => {
  const movement = buildInventoryMovement(
    { id: 'I1', name: 'Oil', stock: 10, store_id: 'STORE-001' },
    { id: 'I1', name: 'Oil', stock: 15, store_id: 'STORE-001' },
    { id: 'STORE-001', name: 'KL' },
    { id: 'U1', name: 'Manager' },
    'PURCHASE_IN',
    '採購入庫：PO-001'
  );

  expect(movement.type).toBe('PURCHASE_IN');
  expect(movement.delta).toBe(5);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/purchaseReceiving.test.ts`

Expected: FAIL at type level because `PURCHASE_IN` is not yet part of `InventoryMovementType`.

- [ ] **Step 3: Write minimal implementation**

Update `src/lib/inventoryMovement.ts`:

```ts
export type InventoryMovementType =
  | 'IN'
  | 'OUT'
  | 'ADJUST'
  | 'LOSS'
  | 'STOCKTAKE_ADJUST'
  | 'PURCHASE_IN';
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/purchaseReceiving.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/inventoryMovement.ts src/lib/purchaseReceiving.test.ts
git commit -m "feat: add purchase inventory movement type"
```

### Task 5: InventoryView Supplier And Purchase Order UI

**Files:**
- Modify: `src/modules/Views.tsx`
- Test: `src/lib/purchaseReceiving.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/purchaseReceiving.test.ts`:

```ts
it('creates supplier and purchase order records that can be persisted', () => {
  const supplier = createSupplier(
    { name: 'Aroma Supply', contactName: 'May', phone: '012-2222222', note: '本地精油供應' },
    { id: 'STORE-001', name: 'KL' }
  );

  const order = createPurchaseOrder(
    {
      supplier,
      note: '每週補貨',
      items: [{ inventoryId: 'I1', itemName: 'Oil', sku: 'OIL-001', orderedQuantity: 12 }]
    },
    { id: 'STORE-001', name: 'KL' },
    { id: 'U1', name: 'Manager' }
  );

  expect(order.supplierId).toBe(supplier.id);
  expect(order.items).toHaveLength(1);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/purchaseReceiving.test.ts`

Expected: PASS or FAIL depending on prior tasks. If already passing, treat this as regression coverage before UI work.

- [ ] **Step 3: Write minimal implementation**

In `src/modules/Views.tsx`, inside `InventoryView`, add state:

```ts
const [suppliers, setSuppliers] = useState<any[]>(() => {
  const saved = localStorage.getItem('suppliers');
  return saved ? JSON.parse(saved) : [];
});
const [purchaseOrders, setPurchaseOrders] = useState<any[]>(() => {
  const saved = localStorage.getItem('purchaseOrders');
  return saved ? JSON.parse(saved) : [];
});
const [purchaseReceipts, setPurchaseReceipts] = useState<any[]>(() => {
  const saved = localStorage.getItem('purchaseReceipts');
  return saved ? JSON.parse(saved) : [];
});
const [showSupplierModal, setShowSupplierModal] = useState(false);
const [supplierDraft, setSupplierDraft] = useState({ name: '', contactName: '', phone: '', note: '' });
const [showPurchaseModal, setShowPurchaseModal] = useState(false);
const [purchaseDraft, setPurchaseDraft] = useState({
  supplierId: '',
  note: '',
  lines: [{ inventoryId: '', orderedQuantity: 1 }]
});
```

Add persistence effects:

```ts
useEffect(() => {
  localStorage.setItem('suppliers', JSON.stringify(suppliers));
}, [suppliers]);

useEffect(() => {
  localStorage.setItem('purchaseOrders', JSON.stringify(purchaseOrders));
}, [purchaseOrders]);

useEffect(() => {
  localStorage.setItem('purchaseReceipts', JSON.stringify(purchaseReceipts));
}, [purchaseReceipts]);
```

Add handlers:

```ts
const scopedSuppliers = suppliers.filter((supplier: any) => !currentStore?.id || supplier.storeId === currentStore.id);
const scopedPurchaseOrders = purchaseOrders.filter((order: any) => !currentStore?.id || order.storeId === currentStore.id).slice(0, 8);
const scopedPurchaseReceipts = purchaseReceipts.filter((receipt: any) => !currentStore?.id || receipt.storeId === currentStore.id).slice(0, 8);

const handleCreateSupplier = () => {
  try {
    const supplier = createSupplier(supplierDraft, currentStore);
    setSuppliers((prev: any[]) => [supplier, ...prev].slice(0, 100));
    setSupplierDraft({ name: '', contactName: '', phone: '', note: '' });
    setShowSupplierModal(false);
  } catch (error: any) {
    if (error.message === 'SUPPLIER_NAME_REQUIRED') alert('供應商名稱必填。');
  }
};

const handleCreatePurchaseOrder = () => {
  const supplier = scopedSuppliers.find((row: any) => row.id === purchaseDraft.supplierId);
  const items = purchaseDraft.lines.map((line: any) => {
    const inventoryItem = scopedInventory.find((item: any) => item.id === line.inventoryId);
    return {
      inventoryId: inventoryItem?.id,
      itemName: inventoryItem?.name,
      sku: inventoryItem?.sku,
      orderedQuantity: Number(line.orderedQuantity || 0)
    };
  });

  try {
    const order = createPurchaseOrder(
      { supplier, note: purchaseDraft.note, items },
      currentStore,
      currentUser
    );
    setPurchaseOrders((prev: any[]) => [order, ...prev].slice(0, 100));
    setPurchaseDraft({ supplierId: '', note: '', lines: [{ inventoryId: '', orderedQuantity: 1 }] });
    setShowPurchaseModal(false);
  } catch (error: any) {
    if (error.message === 'PURCHASE_ITEMS_REQUIRED') alert('採購單至少需要一筆商品。');
    else if (error.message === 'INVALID_ORDER_QUANTITY') alert('採購數量必須大於 0。');
  }
};
```

Add entry buttons near the existing inventory header:

```tsx
<button
  onClick={() => setShowSupplierModal(true)}
  className="px-4 py-3 bg-white rounded-2xl border border-slate-200 font-black text-[10px] uppercase tracking-widest"
>
  供應商
</button>
<button
  onClick={() => setShowPurchaseModal(true)}
  className="px-4 py-3 bg-sky-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest"
>
  建立採購單
</button>
```

Render:

- supplier modal
- purchase order modal
- recent purchase order list with `OPEN / PARTIAL / RECEIVED` badges

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/purchaseReceiving.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/lib/purchaseReceiving.ts src/lib/purchaseReceiving.test.ts
git commit -m "feat: add supplier and purchase order ui"
```

### Task 6: InventoryView Receiving Flow And Ledger Writing

**Files:**
- Modify: `src/modules/Views.tsx`
- Modify: `src/lib/purchaseReceiving.test.ts`
- Modify: `src/lib/inventoryMovement.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/purchaseReceiving.test.ts`:

```ts
it('generates receipt lines for received quantities only', () => {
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

  const activeLines = result.receipt.lines.filter((line: any) => line.receivedThisTime > 0);
  expect(activeLines).toHaveLength(1);
  expect(activeLines[0].inventoryId).toBe('I1');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/purchaseReceiving.test.ts`

Expected: FAIL if receipt payload is not yet structured correctly for UI-ledger usage.

- [ ] **Step 3: Write minimal implementation**

Refine `src/lib/purchaseReceiving.ts` so receipt lines retain all items but can be filtered by `receivedThisTime > 0`.

In `src/modules/Views.tsx`, add state for receiving:

```ts
const [receivingOrderId, setReceivingOrderId] = useState<string | null>(null);
const [receivingLines, setReceivingLines] = useState<Record<string, number>>({});
```

Add open handler:

```ts
const openReceiving = (order: any) => {
  setReceivingOrderId(order.id);
  setReceivingLines(
    Object.fromEntries(order.items.map((item: any) => [item.inventoryId, 0]))
  );
};
```

Add submit handler:

```ts
const handleSubmitReceipt = () => {
  const order = purchaseOrders.find((row: any) => row.id === receivingOrderId);
  if (!order) return;

  try {
    const result = applyPurchaseReceipt(
      order,
      order.items.map((item: any) => ({
        inventoryId: item.inventoryId,
        receivedThisTime: Number(receivingLines[item.inventoryId] || 0)
      })),
      currentStore,
      currentUser
    );

    setPurchaseOrders((prev: any[]) =>
      prev.map((row: any) => (row.id === order.id ? result.updatedOrder : row))
    );

    const movements = result.receipt.lines
      .filter((line: any) => Number(line.receivedThisTime || 0) > 0)
      .map((line: any) => {
        const currentItem = inventory.find((item: any) => item.id === line.inventoryId);
        const nextItem = {
          ...(currentItem || {}),
          stock: Number(currentItem?.stock || 0) + Number(line.receivedThisTime || 0)
        };

        return buildInventoryMovement(
          currentItem,
          nextItem,
          currentStore,
          currentUser,
          'PURCHASE_IN',
          `採購入庫：${result.updatedOrder.orderNumber}`
        );
      });

    setInventory((prev: any[]) =>
      prev.map((item: any) => {
        const line = result.receipt.lines.find(
          (row: any) => row.inventoryId === item.id && Number(row.receivedThisTime || 0) > 0
        );
        return line
          ? { ...item, stock: Number(item.stock || 0) + Number(line.receivedThisTime || 0) }
          : item;
      })
    );

    setInventoryMovements((prev: any[]) => [...movements, ...prev].slice(0, 1000));
    setPurchaseReceipts((prev: any[]) => [result.receipt, ...prev].slice(0, 100));
    setReceivingOrderId(null);
    setReceivingLines({});
  } catch (error: any) {
    if (error.message === 'EMPTY_RECEIPT') alert('本次收貨至少要有一筆大於 0。');
    else if (error.message === 'OVER_RECEIPT') alert('本次收貨不可超過待收數量。');
    else if (error.message === 'INVALID_RECEIPT_QUANTITY') alert('收貨數量不可小於 0。');
  }
};
```

Render:

- receiving panel for `OPEN / PARTIAL` orders
- per-line inputs for `receivedThisTime`
- recent receipt list showing supplier, order number, receiver, and total quantity

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/purchaseReceiving.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/lib/purchaseReceiving.ts src/lib/purchaseReceiving.test.ts src/lib/inventoryMovement.ts
git commit -m "feat: add purchase receiving flow"
```

### Task 7: Full Verification

**Files:**
- Modify: none expected
- Test: all relevant suites

- [ ] **Step 1: Run targeted tests**

Run: `npm test -- src/lib/purchaseReceiving.test.ts src/lib/stocktake.test.ts src/lib/inventoryOperation.test.ts`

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
git add src/lib/purchaseReceiving.ts src/lib/purchaseReceiving.test.ts src/lib/inventoryMovement.ts src/modules/Views.tsx
git commit -m "feat: add purchase receiving workflow"
```

## Self-Review

### Spec coverage

- Supplier creation and selection: covered in Tasks 1, 3, and 5.
- Purchase order creation and `OPEN` state: covered in Tasks 1, 3, and 5.
- Partial receiving and `PARTIAL` status: covered in Task 2 and Task 6.
- Full receipt and `RECEIVED` status: covered in Task 2 and Task 6.
- Conservative receipt difference handling and over-receipt blocking: covered in Task 2 and Task 6.
- `PURCHASE_IN` movement writing and stock updates: covered in Tasks 4 and 6.
- Recent purchase / receipt records inside `INVENTORY`: covered in Tasks 5 and 6.
- Full verification: covered in Task 7.

### Placeholder scan

- No `TODO`, `TBD`, or deferred implementation placeholders remain.
- Each task contains exact file paths, concrete code, and explicit commands.

### Type consistency

- Helper functions remain `createSupplier`, `createPurchaseOrder`, and `applyPurchaseReceipt`.
- Purchase order statuses remain `OPEN`, `PARTIAL`, and `RECEIVED`.
- Inventory movement type remains `PURCHASE_IN`.
- Receipt line field names remain `receivedThisTime`, `newReceivedQuantity`, and `differenceToOrder`.

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-05-02-purchase-receiving-flow.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
