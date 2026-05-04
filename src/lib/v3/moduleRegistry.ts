import { canAccessModule } from '../roleAccess';

export interface V3ModuleItem {
  id: string;
  label: string;
  rail: 'pos' | 'rooms' | 'orders' | 'shift' | 'customers' | 'inventory' | 'reports' | 'staff' | 'approval' | 'settings';
}

const MODULE_ALIASES: Record<string, string> = {
  DASHBOARD: 'REPORTS',
  RECEIPT: 'RESIT',
  ORDERS: 'RESIT'
};

const PRIMARY_MODULES: V3ModuleItem[] = [
  { id: 'POS', label: '收銀工作站', rail: 'pos' },
  { id: 'ROOM', label: '房務調度', rail: 'rooms' },
  { id: 'RESIT', label: '訂單 / 收據', rail: 'orders' },
  { id: 'CASH', label: '班次 / 現金', rail: 'shift' },
  { id: 'CUSTOMER', label: '會員 CRM', rail: 'customers' },
  { id: 'INVENTORY', label: '庫存中心', rail: 'inventory' },
  { id: 'REPORTS', label: '營運報表', rail: 'reports' },
  { id: 'STAFF', label: '員工 / 佣金', rail: 'staff' },
  { id: 'APPROVAL', label: '審核中心', rail: 'approval' },
  { id: 'SETTINGS', label: '系統設定', rail: 'settings' }
];

const ROLE_VISIBLE_MODULES: Record<string, string[]> = {
  Cashier: ['POS', 'ROOM', 'RESIT', 'CASH'],
  Therapist: ['ROOM', 'RESIT', 'STAFF'],
  Manager: ['POS', 'ROOM', 'RESIT', 'CASH', 'CUSTOMER', 'INVENTORY', 'REPORTS', 'STAFF', 'APPROVAL'],
  Admin: PRIMARY_MODULES.map((module) => module.id),
  Owner: PRIMARY_MODULES.map((module) => module.id)
};

export function normalizeModuleId(moduleId: string) {
  return MODULE_ALIASES[moduleId] || moduleId;
}

export function getPrimaryModules() {
  return PRIMARY_MODULES;
}

export function getVisiblePrimaryModules(role: string | undefined) {
  if (!role) return [];
  const allowed = ROLE_VISIBLE_MODULES[role];

  if (allowed) {
    return PRIMARY_MODULES.filter((module) => allowed.includes(module.id));
  }

  return PRIMARY_MODULES.filter((module) => canAccessModule(role, normalizeModuleId(module.id)));
}
