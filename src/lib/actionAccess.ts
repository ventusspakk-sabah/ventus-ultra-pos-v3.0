const ACTIONS_BY_ROLE: Record<string, string[]> = {
  Owner: ['*'],
  Admin: ['*'],
  Manager: ['shift.open', 'shift.close', 'sales.refund', 'reports.view', 'inventory.adjust'],
  Cashier: ['shift.open'],
  Therapist: []
};

export function canPerformAction(role: string | undefined, action: string) {
  if (!role) return false;
  const allowed = ACTIONS_BY_ROLE[role] || [];
  return allowed.includes('*') || allowed.includes(action);
}

