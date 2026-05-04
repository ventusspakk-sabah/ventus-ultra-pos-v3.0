# Payment Security Overlay Modal Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make payment, security, shift, saved-order, and room-assignment overlays read and behave like one coherent commercial system.

**Architecture:** Keep all current business logic intact and limit changes to UI copy, status wording, risk emphasis, and empty-state consistency in `Overlays.tsx`, `PaymentModal.tsx`, and `SecurityPinModal.tsx`.

**Tech Stack:** React, TypeScript, Framer Motion

---

## File Structure

- Modify: `src/modules/Overlays.tsx`
- Modify: `src/components/modals/PaymentModal.tsx`
- Modify: `src/components/modals/SecurityPinModal.tsx`

### Task 1: Payment modal wording and risk feedback
- [ ] Localize checkout wording
- [ ] Improve payment log empty state
- [ ] Improve headcount mismatch copy

### Task 2: Security and overlay consistency
- [ ] Improve PIN modal wording
- [ ] Improve shift diff wording
- [ ] Improve saved order and room assignment empty/validation wording

### Task 3: Verify
- [ ] Run `npm run lint`
- [ ] Run `npm run build`
