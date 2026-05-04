import { describe, expect, it } from 'vitest';
import { canPerformAction } from './actionAccess';

describe('actionAccess', () => {
  it('Cashier 可開班但不可關班與退款', () => {
    expect(canPerformAction('Cashier', 'shift.open')).toBe(true);
    expect(canPerformAction('Cashier', 'shift.close')).toBe(false);
    expect(canPerformAction('Cashier', 'sales.refund')).toBe(false);
  });

  it('Manager 可關班、退款、看報表與調庫存', () => {
    expect(canPerformAction('Manager', 'shift.close')).toBe(true);
    expect(canPerformAction('Manager', 'sales.refund')).toBe(true);
    expect(canPerformAction('Manager', 'reports.view')).toBe(true);
    expect(canPerformAction('Manager', 'inventory.adjust')).toBe(true);
  });

  it('Therapist 不可做管理性操作', () => {
    expect(canPerformAction('Therapist', 'shift.open')).toBe(false);
    expect(canPerformAction('Therapist', 'reports.view')).toBe(false);
    expect(canPerformAction('Therapist', 'inventory.adjust')).toBe(false);
  });
});

