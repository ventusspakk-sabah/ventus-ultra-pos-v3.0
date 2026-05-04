const ALL_TABS = ['main', 'shop', 'payouts', 'receipt', 'billing', 'tax'];

export function canManageHeadOfficeSettings(role?: string) {
  return role === 'Owner' || role === 'Admin';
}

export function getVisibleSettingsTabs(role?: string) {
  if (canManageHeadOfficeSettings(role)) return ALL_TABS;
  return ALL_TABS.filter((tab) => !['billing', 'tax'].includes(tab));
}

