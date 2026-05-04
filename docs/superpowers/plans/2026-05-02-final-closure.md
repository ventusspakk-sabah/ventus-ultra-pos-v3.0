# Final Closure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a final closure pass that applies only essential last-mile fixes, performs final verification, and produces a delivery-ready handoff document.

**Architecture:** Reuse the now-stable product surfaces and avoid new features. This pass focuses on a tiny polish helper for delivery status/copy if needed, selective page-level micro-fixes, a final verification run, and a delivery document in the workspace that summarizes completed capabilities, role/module coverage, acceptance points, and optional future improvements.

**Tech Stack:** React, TypeScript, Vitest, Markdown documentation, existing dashboard/room/inventory/report pages

---

## File Map

- Create: `src/lib/deliverySummary.ts`
  Responsibility: small helper for stable delivery completion/summary labels if needed by tests and docs.
- Create: `src/lib/deliverySummary.test.ts`
  Responsibility: TDD coverage for final summary labels.
- Modify: `src/modules/Views.tsx`
  Responsibility: tiny last-mile UI polish only if truly needed.
- Modify: `src/pages/RoomPage.tsx`
  Responsibility: tiny last-mile polish only if truly needed.
- Create: `delivery-summary.md`
  Responsibility: final delivery handoff document for internal + external review.

## Notes Before Implementation

- Follow `docs/superpowers/specs/2026-05-02-final-closure-design.md`.
- Do not add any new feature module.
- Prefer tiny, targeted fixes only when they improve delivery readiness.
- Delivery document must reflect the verified state of the repository.

### Task 1: Final Summary Helper

**Files:**
- Create: `src/lib/deliverySummary.ts`
- Test: `src/lib/deliverySummary.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { getDeliveryReadinessLabel, getDeliveryMaturityLabel } from './deliverySummary';

describe('deliverySummary', () => {
  it('returns stable delivery labels', () => {
    expect(getDeliveryReadinessLabel('ready')).toBe('可交付');
    expect(getDeliveryReadinessLabel('polish')).toBe('收尾中');
    expect(getDeliveryMaturityLabel(99)).toBe('接近正式交付');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/deliverySummary.test.ts`

Expected: FAIL with `Cannot find module './deliverySummary'`

- [ ] **Step 3: Write minimal implementation**

```ts
export function getDeliveryReadinessLabel(state: 'ready' | 'polish') {
  return state === 'ready' ? '可交付' : '收尾中';
}

export function getDeliveryMaturityLabel(progress: number) {
  return progress >= 99 ? '接近正式交付' : '持續完善中';
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/deliverySummary.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/deliverySummary.ts src/lib/deliverySummary.test.ts
git commit -m "feat: add delivery summary helper"
```

### Task 2: Last-Mile UI Micro-Fixes

**Files:**
- Modify: `src/modules/Views.tsx`
- Modify: `src/pages/RoomPage.tsx`
- Modify: `src/lib/deliverySummary.test.ts`

- [ ] **Step 1: Write the failing test**

Append to `src/lib/deliverySummary.test.ts`:

```ts
it('keeps final delivery labels stable for handoff copy', () => {
  expect(getDeliveryReadinessLabel('ready')).toContain('交付');
  expect(getDeliveryMaturityLabel(98)).toBe('持續完善中');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/lib/deliverySummary.test.ts`

Expected: FAIL until helper surface is complete for final copy needs.

- [ ] **Step 3: Write minimal implementation**

Perform only tiny high-value polish in `src/modules/Views.tsx` / `src/pages/RoomPage.tsx`, such as:

- align the last remaining inconsistent section subtitles
- align any obvious empty-state spacing/class mismatch
- remove one-off wording that conflicts with the shared polished copy

Do **not** restructure large blocks.

If no code fix is actually needed after review, keep this task limited to the helper/test completion and proceed.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/lib/deliverySummary.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/Views.tsx src/pages/RoomPage.tsx src/lib/deliverySummary.ts src/lib/deliverySummary.test.ts
git commit -m "feat: polish final delivery surface"
```

### Task 3: Final Verification

**Files:**
- Modify: none expected
- Test: all relevant suites

- [ ] **Step 1: Run targeted tests**

Run: `npm test -- src/lib/deliverySummary.test.ts src/lib/uiCopy.test.ts src/lib/ownerBusinessHome.test.ts src/lib/storeKpiHome.test.ts`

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
git add src/lib/deliverySummary.ts src/lib/deliverySummary.test.ts
git commit -m "chore: verify final delivery state"
```

### Task 4: Delivery Handoff Document

**Files:**
- Create: `delivery-summary.md`

- [ ] **Step 1: Draft the delivery document**

Create `delivery-summary.md` with these sections:

```md
# 專案最終交付總覽

## 交付狀態
- 完成度
- 目前版本狀態
- 驗證結果摘要

## 已完成功能地圖
- 現場操作層
- 店經理營運層
- 老闆 / 總部經營層

## 角色 / 模組對照
- Owner
- Admin
- Manager
- Cashier
- Therapist

## 驗收清單
- 多門店
- 排班
- 房間
- 庫存
- 報表
- 首頁 / KPI

## 建議交付說法
- 對外說法
- 對內交接說法

## 剩餘可選優化
- 1%~2% 後續項
```

- [ ] **Step 2: Fill the document with verified content**

Use the actual verified state from this session:

- final completion estimate
- full test status
- lint/build status
- major finished modules

Do not use placeholders.

- [ ] **Step 3: Verify the document is accurate**

Read back `delivery-summary.md` and confirm:

- no placeholder language
- no contradictions with current implemented features
- no fabricated metrics beyond the completion estimate

- [ ] **Step 4: Commit**

```bash
git add delivery-summary.md
git commit -m "docs: add final delivery summary"
```

### Task 5: Final Package Refresh

**Files:**
- Modify: none expected

- [ ] **Step 1: Refresh the delivery zip**

Run:

```bash
zip -r "/workspace/ventus-ultra-pos-v2.0-all-tools.zip" "ventus-ultra-pos-v2.0" -x "*/node_modules/*" "*/dist/*" "*/.git/*"
```

- [ ] **Step 2: Validate the zip contents**

Confirm:

- no `node_modules`
- no `dist`
- final docs included

- [ ] **Step 3: Commit if any tracked delivery doc changed**

```bash
git add delivery-summary.md
git commit -m "chore: refresh final delivery package"
```

## Self-Review

### Spec coverage

- Last micro-fix scope: covered in Task 2.
- Final verification: covered in Task 3.
- Delivery document: covered in Task 4.
- Package refresh: covered in Task 5.

### Placeholder scan

- No `TODO`, `TBD`, or vague deferred notes remain.
- Every task includes concrete code and exact commands.

### Type consistency

- Helper names remain `getDeliveryReadinessLabel` and `getDeliveryMaturityLabel`.
- Delivery doc filename remains `delivery-summary.md`.
- Verification uses the actual repository state.

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-05-02-final-closure.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
