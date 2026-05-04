import { USERS } from '../src/modules/BusinessLogic';

export type PermissionKey =
  | 'sales.checkout'
  | 'sales.refund'
  | 'sales.discount'
  | 'shift.open'
  | 'shift.close'
  | 'inventory.adjust'
  | 'inventory.purchase'
  | 'inventory.count'
  | 'commission.batch_pay'
  | 'withdrawal.overdraw'
  | 'withdrawal.process'
  | 'payments.manage'
  | 'hardware.print'
  | 'audit.view';

export type RBACUser = {
  id: string;
  pin: string;
  name: string;
  role: string;
  store_id?: string | null;
  isManager?: boolean;
};

const ROLE_PERMISSIONS: Record<string, PermissionKey[]> = {
  Owner: [
    'sales.checkout',
    'sales.refund',
    'sales.discount',
    'shift.open',
    'shift.close',
    'inventory.adjust',
    'inventory.purchase',
    'inventory.count',
    'commission.batch_pay',
    'withdrawal.overdraw',
    'withdrawal.process',
    'payments.manage',
    'hardware.print',
    'audit.view'
  ],
  Admin: [
    'sales.checkout',
    'sales.refund',
    'sales.discount',
    'shift.open',
    'shift.close',
    'inventory.adjust',
    'inventory.purchase',
    'inventory.count',
    'commission.batch_pay',
    'withdrawal.overdraw',
    'withdrawal.process',
    'payments.manage',
    'hardware.print',
    'audit.view'
  ],
  Manager: [
    'sales.checkout',
    'sales.refund',
    'sales.discount',
    'shift.open',
    'shift.close',
    'inventory.adjust',
    'inventory.purchase',
    'inventory.count',
    'commission.batch_pay',
    'withdrawal.overdraw',
    'withdrawal.process',
    'payments.manage',
    'hardware.print',
    'audit.view'
  ],
  Cashier: ['sales.checkout', 'shift.open', 'hardware.print'],
  Therapist: []
};

export function getUserFromPin(pin: string | undefined | null, db?: any): RBACUser | null {
  if (!pin) return null;
  if (db) {
    const row = db
      .prepare('SELECT id, pin, name, role, store_id, can_login FROM employee_accounts WHERE pin = ? AND can_login = 1 AND status = ? LIMIT 1')
      .get(pin, 'active') as any;
    if (row) {
      return { id: row.id, pin: row.pin, name: row.name, role: row.role, store_id: row.store_id, isManager: row.role === 'Admin' || row.role === 'Manager' || row.role === 'Owner' };
    }
  }
  const u = Object.values(USERS).find((x: any) => x?.pin === pin) as any;
  if (!u) return null;
  return { id: u.id, pin: u.pin, name: u.name, role: u.role, isManager: u.isManager };
}

export function hasPermission(user: RBACUser | null, perm: PermissionKey): boolean {
  if (!user) return false;
  const perms = ROLE_PERMISSIONS[user.role] || [];
  return perms.includes(perm);
}
