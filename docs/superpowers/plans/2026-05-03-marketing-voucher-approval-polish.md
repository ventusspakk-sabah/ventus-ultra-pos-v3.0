# Marketing Voucher Approval Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Polish marketing coupons and approval workflows into clearer commercial admin views.

**Architecture:** Keep current coupon and voucher approval data unchanged. Improve `MarketingView` and `VoucherApprovalView` in `Views.tsx` with summary cards, clearer status labels, and stronger empty states.

**Tech Stack:** React, TypeScript, existing `Views.tsx`

---

## File Structure

- Modify: `src/modules/Views.tsx`

### Task 1: Marketing Summary
- [ ] Add coupon summary derivations
- [ ] Render summary cards
- [ ] Improve coupon row labels and empty state

### Task 2: Approval Summary
- [ ] Add pending/approved/rejected derivations
- [ ] Render summary cards
- [ ] Improve row labels and empty state

### Task 3: Verify
- [ ] Run `npm run lint`
- [ ] Run `npm run build`
