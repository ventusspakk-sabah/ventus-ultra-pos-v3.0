# Receipt Accounting Commission CashFlow Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Polish receipts, accounting, commission, and cashflow views into a clearer commercial post-transaction workspace with stronger summaries, risk signals, and readable action paths.

**Architecture:** Keep existing receipt, voucher, debt, shift, and commission data structures untouched. Improve `Views.tsx` with new summary cards, better status wording, and clearer operational empty states, while adding only lightweight derived calculations directly in the views.

**Tech Stack:** React, TypeScript, existing `Views.tsx`, existing order/voucher/shift data from `usePos`

---

## File Structure

- Modify: `src/modules/Views.tsx`
  - Responsibility: polish `ReceiptView`, `AccountingView`, `CommissionView`, and `CashFlowView`

### Task 1: Add Receipt And Accounting Summaries

**Files:**
- Modify: `src/modules/Views.tsx`

- [ ] **Step 1: Add receipt summary derivations**

Inside `ReceiptView`, derive:

```ts
const receiptSummary = {
  total: scopedHistory.length,
  completed: scopedHistory.filter((row: any) => row.status !== 'voided').length,
  voided: scopedHistory.filter((row: any) => row.status === 'voided').length,
  revenue: scopedHistory
    .filter((row: any) => row.status !== 'voided')
    .reduce((sum: number, row: any) => sum + Number(row.grandTotal || 0), 0)
};
```

- [ ] **Step 2: Render receipt summary cards**

At the top of `ReceiptView`, add four cards for:

- 今日單據
- 已完成
- 已退款
- 今日營收

- [ ] **Step 3: Add accounting summary derivations**

Inside `AccountingView`, derive:

```ts
const ledgerCount = vouchers.length;
const expenseCount = vouchers.filter((v: any) => Number(v.amount) < 0).length;
const incomeCount = vouchers.filter((v: any) => Number(v.amount) > 0).length;
```

- [ ] **Step 4: Render accounting summary cards**

Above the tabs in `AccountingView`, add summary cards for:

- 總記錄數
- 支出筆數
- 收入筆數
- 總欠款

- [ ] **Step 5: Verify visual compilation**

Run:

```bash
npm run lint
```

Expected:

- PASS

### Task 2: Improve Receipt And Accounting Readability

**Files:**
- Modify: `src/modules/Views.tsx`

- [ ] **Step 1: Strengthen receipt card wording**

In each receipt card, make the detail labels clearer:

- `經手`
- `支付總額`
- `服務內容`

and add a small current-store context line if available.

- [ ] **Step 2: Improve receipt empty state**

Replace generic history empty state with:

```tsx
目前沒有可顯示的單據紀錄
```

or therapist-specific wording if role is therapist.

- [ ] **Step 3: Improve accounting ledger rows**

Add clearer labels for:

- 單號
- 類型
- 操作人
- 建立時間

without changing the underlying voucher data.

- [ ] **Step 4: Improve debt section messaging**

In `DEBTS`, add a header hint such as:

```tsx
待收欠款顧客清單，請優先跟進金額較高或最久未收款的帳目
```

and show an empty state if there are no debts.

- [ ] **Step 5: Improve recon placeholder clarity**

Keep the current placeholder, but change copy to describe it as:

- 目前支援匯入銀行 CSV 對賬草稿
- 尚未接銀行自動串接

### Task 3: Improve Commission And CashFlow Summaries

**Files:**
- Modify: `src/modules/Views.tsx`

- [ ] **Step 1: Add commission summary derivations**

Inside `CommissionView`, derive:

- staff count in scope
- total pending commission
- total withdrawn if derivable from vouchers / withdrawals already present

If withdrawn is not safely derivable, only show total pending and staff count.

- [ ] **Step 2: Render commission summary cards**

At the top of `CommissionView`, add cards for:

- 技師數
- 待結算提成
- 已提領 / 已結算（only if safely derivable)
- 目前分店

- [ ] **Step 3: Improve commission row readability**

Strengthen each row/card to show clearer labels:

- 今日單量
- 今日營收
- 待提成

Use existing order history/staff data already present in the view.

- [ ] **Step 4: Add cashflow summary derivations**

Inside `CashFlowView`, derive:

- total shifts
- open shift count
- latest shift balance / variance if the view already has these fields

- [ ] **Step 5: Render cashflow summary cards**

At the top of `CashFlowView`, add summary cards for:

- 班次数
- 開班中
- 最近結餘
- 差異提示

### Task 4: Improve CashFlow / Commission Risk Messaging

**Files:**
- Modify: `src/modules/Views.tsx`

- [ ] **Step 1: Improve commission empty state**

Replace generic text with:

```tsx
目前沒有可顯示的提成資料
```

- [ ] **Step 2: Improve cashflow empty state**

Replace generic text with:

```tsx
目前沒有班次現金流資料
```

- [ ] **Step 3: Add risk wording for shift variance**

Where a shift has mismatch / non-zero difference, render clearer text like:

- `需對帳`
- `結班差異`

with amber/rose styling depending on severity.

- [ ] **Step 4: Keep current actions but improve labels**

Keep existing buttons/actions, but prefer clearer copy such as:

- `重新列印`
- `分享單據`
- `記錄開支`
- `查看班次`

- [ ] **Step 5: Run lint after wording changes**

Run:

```bash
npm run lint
```

Expected:

- PASS

### Task 5: Verify Group B Polish

**Files:**
- Verify: `src/modules/Views.tsx`

- [ ] **Step 1: Run lint**

Run:

```bash
npm run lint
```

Expected:

- PASS

- [ ] **Step 2: Run build**

Run:

```bash
npm run build
```

Expected:

- PASS

- [ ] **Step 3: Manual checklist**

Confirm from code that:

- receipt summary cards exist
- accounting summary cards exist
- debt and recon copy is clearer
- commission summary is more readable
- cashflow summary and risk wording are clearer

- [ ] **Step 4: Optional focused smoke test**

Run:

```bash
npm test -- src/lib/roleDataAccess.test.ts
```

Expected:

- PASS

- [ ] **Step 5: Commit**

If git is available:

```bash
git add src/modules/Views.tsx
git commit -m "feat: polish receipt accounting commission cashflow views"
```

Otherwise skip and report the real environment constraint.
