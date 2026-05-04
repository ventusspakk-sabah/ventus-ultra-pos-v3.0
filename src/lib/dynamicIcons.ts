import * as Icons from 'lucide-react';
import { LucideIcon } from 'lucide-react';

export const getIconComponent = (iconName: string): LucideIcon | null => {
  return (Icons as any)[iconName] || null;
};

export const availableIcons = [
  'ShoppingCart', 'Home', 'Users', 'Package', 'Settings', 'ClipboardList',
  'BedDouble', 'Banknote', 'TrendingUp', 'Calendar', 'Bell', 'Shield',
  'Database', 'CreditCard', 'Award', 'LayoutDashboard', 'FileText',
  'Calculator', 'Camera', 'Lock', 'Menu', 'Search', 'Plus', 'Minus',
  'Trash2', 'Edit3', 'Save', 'X', 'Check', 'ChevronRight', 'ArrowRight',
  'Droplet', 'Hand', 'ShoppingBag', 'Grid', 'Palette', 'Layout', 'Eye',
  'EyeOff', 'GripVertical', 'PlusCircle', 'MinusCircle', 'RefreshCw'
];
