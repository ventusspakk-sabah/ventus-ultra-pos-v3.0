# POS Commercial Full Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade POS into a more complete commercial-grade checkout flow with clearer cart cards, drawer-based item editing, stronger quantity/headcount feedback, and better mobile/APK usability.

**Architecture:** Keep the existing cart, pricing, tax, and headcount rules as the single source of truth. Extend `POSView` with lightweight UI state for active cart item editing and stronger summary/validation rendering, while reusing `validateHeadcount` and existing cart item fields (`qty`, `paxM`, `paxF`) rather than introducing a second cart structure.

**Tech Stack:** React, TypeScript, Framer Motion, existing `POSView`, existing `validateHeadcount` helper

---

## File Structure

- Modify: `src/lib/validateHeadcount.test.ts`
  - Responsibility: cover clearer headcount mismatch messaging inputs
- Modify: `src/modules/Views.tsx`
  - Responsibility: enhance POS cart cards, add cart item drawer editing, and improve mobile/desktop POS summaries

### Task 1: Add Failing Validation Tests For Clearer POS Feedback

**Files:**
- Modify: `src/lib/validateHeadcount.test.ts`

- [ ] **Step 1: Add mismatch quantity test**

Append:

```ts
it('returns required and actual counts for mismatched service headcount', () => {
  const result = validateHeadcount([
    { id: 'S1', type: 'service', qty: 2, paxM: 1, paxF: 0 }
  ]);

  expect(result.ok).toBe(false);
  expect(result.required).toBe(2);
  expect(result.actual).toBe(1);
});
```

- [ ] **Step 2: Add balanced service test**

Append:

```ts
it('returns ok when service headcount matches total pax', () => {
  const result = validateHeadcount([
    { id: 'S1', type: 'service', qty: 2, paxM: 1, paxF: 1 }
  ]);

  expect(result.ok).toBe(true);
});
```

- [ ] **Step 3: Run the tests**

Run:

```bash
npm test -- src/lib/validateHeadcount.test.ts
```

Expected:

- PASS if helper already covers these cases
- If PASS, proceed without helper changes

### Task 2: Add POS Cart Drawer State And Editing Actions

**Files:**
- Modify: `src/modules/Views.tsx`

- [ ] **Step 1: Add UI state for active cart item**

In `POSView`, add:

```ts
const [editingCartIndex, setEditingCartIndex] = useState<number | null>(null);
```

and derive:

```ts
const editingCartItem = editingCartIndex === null ? null : cart[editingCartIndex] || null;
```

- [ ] **Step 2: Add cart quantity update helper**

Add helper:

```ts
const handleUpdateCartQty = (idx: number, qty: number) => {
  const nextQty = Math.max(1, Number(qty || 1));
  const next = [...cart];
  next[idx] = { ...next[idx], qty: nextQty };
  setCart(next);
};
```

- [ ] **Step 3: Add cart item note helper**

Add helper:

```ts
const handleUpdateCartNote = (idx: number, note: string) => {
  const next = [...cart];
  next[idx] = { ...next[idx], note };
  setCart(next);
};
```

- [ ] **Step 4: Add remove helper that also clears editing state**

Add helper:

```ts
const handleRemoveCartItem = (idx: number) => {
  setCart((prev: any[]) => prev.filter((_: any, i: number) => i !== idx));
  setEditingCartIndex((current) => (current === idx ? null : current));
};
```

- [ ] **Step 5: Keep item selection increment behavior**

Do not replace `handleItemSelect`; keep the existing auto-increment behavior for repeated taps.

### Task 3: Upgrade Cart Cards For Mobile And Desktop

**Files:**
- Modify: `src/modules/Views.tsx`

- [ ] **Step 1: Make each cart card clickable**

In both mobile and desktop cart lists, wrap the item info block so clicking the card runs:

```ts
setEditingCartIndex(idx)
```

without interfering with the delete button.

- [ ] **Step 2: Add visible summary chips**

On each cart card, add chips showing:

- `Qty {item.qty}`
- `M {item.paxM || 0}`
- `F {item.paxF || 0}`
- `RM {(item.price * item.qty).toFixed(2)}`

- [ ] **Step 3: Add optional note preview**

If `item.note` exists, render:

```tsx
<div className="text-[9px] font-bold text-slate-500 mt-2 line-clamp-2">{item.note}</div>
```

- [ ] **Step 4: Improve headcount status message**

Replace current mismatch text with:

```tsx
{hc.ok
  ? '✅ 客數匹配'
  : `⚠️ 還需調整人頭：目前 ${hc.actual} / 應有 ${hc.required}`}
```

- [ ] **Step 5: Add a secondary summary hint**

Under the validation pill, add a smaller line:

```tsx
{!hc.ok && <div className="text-[9px] font-bold text-rose-500 text-center">請在購物車項目內補足男女人數</div>}
```

### Task 4: Add Bottom Drawer Cart Editing

**Files:**
- Modify: `src/modules/Views.tsx`

- [ ] **Step 1: Add drawer container**

At the bottom of `POSView`, render a bottom drawer when `editingCartItem` exists.

The drawer should include:

- item name
- category
- subtotal
- close button

- [ ] **Step 2: Add quantity controls**

Inside the drawer add:

- `- / +` quantity buttons
- current quantity

wired to `handleUpdateCartQty`.

- [ ] **Step 3: Add pax controls**

Inside the drawer add:

- `M - / +`
- `F - / +`

wired to `handleUpdateCartPax`.

- [ ] **Step 4: Add note editor**

Add:

```tsx
<textarea
  value={editingCartItem.note || ''}
  onChange={(e) => handleUpdateCartNote(editingCartIndex!, e.target.value)}
  placeholder="備註（選填）"
/>
```

- [ ] **Step 5: Add delete button**

Add a delete button that runs:

```ts
handleRemoveCartItem(editingCartIndex!)
```

### Task 5: Verify POS Commercial Polish

**Files:**
- Verify: `src/modules/Views.tsx`
- Verify: `src/lib/validateHeadcount.test.ts`

- [ ] **Step 1: Run headcount tests**

Run:

```bash
npm test -- src/lib/validateHeadcount.test.ts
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

- [ ] **Step 4: Manual checklist**

Confirm from code that:

- cart cards show qty/M/F directly
- clicking a cart item opens drawer editing
- quantity, pax, note, and delete update instantly
- mismatch feedback is clearer
- mobile and desktop both use the improved flow

- [ ] **Step 5: Commit**

If git is available:

```bash
git add src/modules/Views.tsx src/lib/validateHeadcount.test.ts
git commit -m "feat: upgrade pos cart editing flow"
```

Otherwise skip and report the real environment constraint.
