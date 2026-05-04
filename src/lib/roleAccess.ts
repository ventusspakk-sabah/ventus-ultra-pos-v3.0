const MODULES_BY_ROLE: Record<string, string[]> = {
  Owner: ['*'],
  Admin: ['*'],
  Manager: ['POS', 'ROOM', 'RESIT', 'DASHBOARD', 'REPORTS', 'CASH', 'CUSTOMER', 'MENU', 'APPT', 'STAFF', 'COMMISSION', 'ACCOUNTING', 'APPROVAL', 'NOTIFICATIONS', 'INVENTORY'],
  Cashier: ['POS', 'ROOM', 'RESIT', 'CASH'],
  Therapist: ['ROOM', 'APPT', 'RESIT', 'COMMISSION']
};

const MODULE_ALIASES: Record<string, string> = {
  REPORTS: 'DASHBOARD',
  RECEIPT: 'RESIT',
  ORDERS: 'RESIT'
};

function normalizeModuleId(moduleId: string) {
  return MODULE_ALIASES[moduleId] || moduleId;
}

const QUICK_ACTIONS_BY_ROLE: Record<string, string[]> = {
  Owner: ['POS', 'ROOM', 'COMMISSION', 'MENU', 'ACCOUNTING'],
  Admin: ['POS', 'ROOM', 'COMMISSION', 'MENU', 'ACCOUNTING'],
  Manager: ['POS', 'ROOM', 'COMMISSION', 'MENU', 'ACCOUNTING'],
  Cashier: ['POS', 'ROOM', 'MENU'],
  Therapist: ['ROOM']
};

export function canAccessModule(role: string | undefined, moduleId: string) {
  if (!role) return false;
  const allowed = MODULES_BY_ROLE[role] || [];
  const normalizedModuleId = normalizeModuleId(moduleId);
  return allowed.includes('*') || allowed.some((entry) => normalizeModuleId(entry) === normalizedModuleId);
}

export function getVisibleModules(role: string | undefined, moduleIds: string[]) {
  return moduleIds.filter((id) => canAccessModule(role, id));
}

export function canUseQuickAction(role: string | undefined, actionId: string) {
  if (!role) return false;
  return (QUICK_ACTIONS_BY_ROLE[role] || []).includes(actionId);
}
