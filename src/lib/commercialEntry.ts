export type EntryView = 'SETUP' | 'LOGIN' | 'DIRECTORY';

export function getStartupView(input: {
  setupCompleted: boolean;
  currentUser: any | null;
}): EntryView {
  if (!input.setupCompleted) return 'SETUP';
  if (!input.currentUser) return 'LOGIN';
  return 'DIRECTORY';
}

export function isDefaultCommercialPin(pin: string) {
  return pin === '2166';
}

export function buildDefaultCommercialAdmin(adminName?: string) {
  return {
    id: 'DEFAULT-ADMIN',
    name: adminName?.trim() || 'Ventus Admin',
    role: 'Admin',
    pin: '2166',
    isManager: true
  };
}

export function buildDefaultCommercialSubscription() {
  return {
    plan_code: 'PRO',
    billing_cycle: 'monthly',
    tax_addon_enabled: 0
  };
}

export function buildDefaultCommercialPolicy() {
  return {
    isPaid: true,
    historyDays: null,
    canExport: true,
    canUseAdvancedSearch: true,
    canUseTaxReports: false,
    maxAdminLogins: null,
    canCreateStaffLogin: true
  };
}
