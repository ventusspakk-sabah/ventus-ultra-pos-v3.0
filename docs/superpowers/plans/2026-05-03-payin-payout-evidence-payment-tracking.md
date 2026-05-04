# Pay In Payout Evidence Payment Tracking Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add first-pass pay-in/payout tracking with attachments, payment status, rule-based verification, and traceable records inside the existing accounting workflow.

**Architecture:** Introduce a lightweight `moneyFlows` record stream alongside existing vouchers, using a dedicated helper for record creation, verification, and timeline building. Reuse `PosContext` for persistence and surface the workflow inside accounting/settings views without replacing current voucher or receipt logic.

**Tech Stack:** React, TypeScript, localStorage-backed app state, Vitest

---

## File Structure

- Create: `src/lib/paymentTracking.ts`
- Create: `src/lib/paymentTracking.test.ts`
- Modify: `src/context/PosContext.tsx`
- Modify: `src/modules/Views.tsx`

### Task 1: Helper

**Files:**
- Create: `src/lib/paymentTracking.ts`
- Create: `src/lib/paymentTracking.test.ts`

- [ ] **Step 1: Write failing tests**
- [ ] **Step 2: Verify red**
- [ ] **Step 3: Implement `createMoneyFlowRecord`, `verifyMoneyFlowRecord`, `buildMoneyFlowTimeline`**
- [ ] **Step 4: Verify green**

### Task 2: Context State

**Files:**
- Modify: `src/context/PosContext.tsx`

- [ ] **Step 1: Add `moneyFlows` state and setter**
- [ ] **Step 2: Persist to localStorage**
- [ ] **Step 3: Expose through provider**

### Task 3: Accounting / Tracking UI

**Files:**
- Modify: `src/modules/Views.tsx`

- [ ] **Step 1: Add Pay In / Payout summary cards**
- [ ] **Step 2: Add create form**
- [ ] **Step 3: Add file attachment metadata capture**
- [ ] **Step 4: Show payment status and verification status**
- [ ] **Step 5: Show record timeline and trace fields**

### Task 4: Verification

**Files:**
- Verify: `src/lib/paymentTracking.ts`
- Verify: `src/context/PosContext.tsx`
- Verify: `src/modules/Views.tsx`

- [ ] **Step 1: Run `npm test -- src/lib/paymentTracking.test.ts`**
- [ ] **Step 2: Run `npm run lint`**
- [ ] **Step 3: Run `npm run build`**
