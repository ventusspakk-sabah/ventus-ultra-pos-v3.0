import { describe, expect, it } from 'vitest';
import { filterCommissionStaffByRole, filterOrderHistoryByRole } from './roleDataAccess';

describe('roleDataAccess', () => {
  it('Therapist 應只看到指派給自己的訂單', () => {
    const orders = [
      {
        id: 'O1',
        items: [{ assignedStaff: [{ staffId: 'EMP-T1', name: 'Therapist A' }] }]
      },
      {
        id: 'O2',
        items: [{ assignedStaff: [{ staffId: 'EMP-T2', name: 'Therapist B' }] }]
      }
    ];

    const scoped = filterOrderHistoryByRole(orders as any[], { id: 'EMP-T1', role: 'Therapist' });
    expect(scoped.map((x: any) => x.id)).toEqual(['O1']);
  });

  it('Therapist 在佣金頁應只看到自己', () => {
    const staff = [
      { id: 'EMP-T1', name: 'Therapist A', balance: 100 },
      { id: 'EMP-T2', name: 'Therapist B', balance: 80 }
    ];

    const scoped = filterCommissionStaffByRole(staff as any[], { id: 'EMP-T2', role: 'Therapist' });
    expect(scoped).toHaveLength(1);
    expect(scoped[0].id).toBe('EMP-T2');
  });

  it('Manager 應可看到全部訂單與全部員工佣金', () => {
    const orders = [{ id: 'O1', items: [] }, { id: 'O2', items: [] }];
    const staff = [{ id: 'EMP-T1' }, { id: 'EMP-T2' }];
    expect(filterOrderHistoryByRole(orders as any[], { id: 'M1', role: 'Manager' })).toHaveLength(2);
    expect(filterCommissionStaffByRole(staff as any[], { id: 'M1', role: 'Manager' })).toHaveLength(2);
  });
});

