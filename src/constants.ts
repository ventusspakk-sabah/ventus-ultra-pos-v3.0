
import { PaymentMethod, MenuItem, SystemSettings } from './types';

export const DEFAULT_SETTINGS: SystemSettings = {
  businessName: 'Ventus Spa & Wellness',
  businessAddress: '123 Jalan Ampang, Kuala Lumpur',
  phone: '+60 3-1234 5678',
  sstRate: 0.06,
  sstNumber: 'W10-1234-567890',
  warningHours: 24,
  strictHeadcount: true,
  insufficientTechAction: 'prompt',
  assignmentStrategy: 'shift_order',
  auto_print: true,
  auto_assign: true,
  currency: 'RM',
  admin_pin: '8888',
  features: {
    enableStrictAudit: true,
    enableVirtualKeyboard: true
  },
  printSettings: {
    activeTemplate: 'standard',
    paperWidth: '80mm',
    footerText: 'Thank you for visiting Ventus Spa! Please come again.'
  }
};

export const PAYMENT_METHODS: PaymentMethod[] = [
  { id: 'cash', name: 'Cash', icon: '💵', enabled: true },
  { id: 'grabpay', name: 'GrabPay', icon: '🥝', enabled: true, requires_reference: true },
  { id: 'tng', name: 'Touch n Go', icon: '🔵', enabled: true, requires_reference: true },
  { id: 'card', name: 'Credit/Debit Card', icon: '💳', enabled: true, requires_reference: true },
  { id: 'points', name: 'Membership Points', icon: '⭐', enabled: true }
];

export const MENU_ITEMS: MenuItem[] = [
  { id: 'pos', path: '/pos', label: 'Point of Sale', icon: '🏪', enabled: true, sortOrder: 1 },
  { id: 'orders', path: '/orders', label: 'Transaction Records', icon: '📜', enabled: true, sortOrder: 2 },
  { id: 'status', path: '/status', label: 'Room Allocation', icon: '🗺️', enabled: true, sortOrder: 3 },
  { id: 'customers', path: '/customers', label: 'Membership Hub', icon: '👥', enabled: true, sortOrder: 4 },
  { id: 'commission', path: '/commission', label: 'Payroll & Comm', icon: '💰', enabled: true, sortOrder: 5 },
  { id: 'audit', path: '/audit', label: 'Financial Audit', icon: '⚖️', enabled: true, sortOrder: 6 },
  { id: 'reports', path: '/reports', label: 'Data Reports', icon: '📊', enabled: true, sortOrder: 7 },
  { id: 'settings', path: '/settings', label: 'System Settings', icon: '⚙️', enabled: true, sortOrder: 8 }
];

export const CATEGORIES = [
  'Massage',
  'Facial',
  'Body Treatment',
  'Nail Care',
  'Packages',
  'Add-ons'
];
