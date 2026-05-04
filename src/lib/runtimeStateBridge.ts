import { DEFAULT_SETTINGS, MENU_ITEMS, PAYMENT_METHODS } from '../constants';
import { AppState, Order, PosOrder, PosPaymentLine, PosShift, PosVoucher, Room, Shift, User } from '../types';

export type RuntimeRoomStatus = 'VACANT' | 'OCCUPIED' | 'CLEANING';

export interface PosRuntimeSnapshot {
  currentUser?: User | null;
  currentStore?: any;
  currentShift?: PosShift | null;
  items?: any[];
  staff?: any[];
  rooms?: Array<Room & Record<string, any>>;
  customers?: any[];
  orderHistory?: PosOrder[];
  vouchers?: PosVoucher[];
  layoutElements?: any[];
  taxRate?: number;
}

function toLegacyShift(shift: PosShift | null | undefined): Shift | null {
  if (!shift) return null;

  return {
    id: shift.id,
    cashier_id: 'POS-CASHIER',
    cashier_name: shift.operator || 'Cashier',
    store_id: 'POS-STORE',
    opened_at: shift.startTime,
    closed_at: shift.endTime,
    opening_cash: Number(shift.initialCash || 0),
    closing_cash: shift.actualCash,
    expected_closing_cash: Number((shift.initialCash || 0) + (shift.cashSales || 0)),
    status: shift.status === 'CLOSED' ? 'closed' : 'open'
  };
}

function toLegacyPaymentMethods(lines: PosPaymentLine[] = []) {
  return lines.map((line) => ({
    method: line.method,
    amount: Number(line.amt || 0)
  }));
}

function toLegacyOrder(order: PosOrder): Order {
  return {
    id: order.id,
    order_no: order.orderNumber || order.id,
    customer_name: order.customerName || 'Walk-in',
    customer_id: order.customerId || undefined,
    items: [],
    subtotal: Number(order.subtotal || 0),
    discount_amount: Number(order.pointsDiscount || 0),
    tax_amount: Number(order.tax || 0),
    final_amount: Number(order.grandTotal || 0),
    payment_methods: toLegacyPaymentMethods(order.payment?.lines || []),
    change: Math.max(0, Number(order.payment?.paid || 0) - Number(order.grandTotal || 0)),
    status: order.status === 'voided' ? 'cancelled' : order.status === 'paid' ? 'completed' : order.status,
    payment_status: order.status === 'voided' ? 'refunded' : order.status === 'paid' ? 'paid' : 'unpaid',
    created_at: order.timestamp,
    completed_at: order.completedAt,
    synced: true,
    therapists: [],
    commission_assigned: Boolean(order.staffCommissions || order.manualCommissions),
    is_void: order.status === 'voided',
    refund_amount: order.status === 'voided' ? Number(order.grandTotal || 0) : undefined,
    refund_id: order.status === 'voided' ? `RFD-${order.id}` : undefined,
    refund_reason: order.status === 'voided' ? 'POS Refund' : undefined
  };
}

export function normalizeRoomStatusValue(status: string | undefined | null): RuntimeRoomStatus {
  if (status === 'occupied' || status === 'OCCUPIED') return 'OCCUPIED';
  if (status === 'cleaning' || status === 'CLEANING') return 'CLEANING';
  return 'VACANT';
}

export function normalizeRoomRows<T extends { status?: string | undefined | null }>(rooms: T[] = []): Array<T & { status: RuntimeRoomStatus }> {
  return rooms.map((room) => ({
    ...room,
    status: normalizeRoomStatusValue(room?.status)
  }));
}

export function buildLegacyAppStateFromPos(pos: PosRuntimeSnapshot): AppState {
  return {
    user: pos.currentUser || null,
    store: pos.currentStore || null,
    services: (pos.items || []).map((item: any, index: number) => ({
      id: item.id,
      name: item.name,
      duration_minutes: Number(item.duration || 60),
      price: Number(item.price || 0),
      category: item.cat || item.category || 'General',
      required_skills: item.requiredSkills || [],
      required_gender: 'both',
      commission_rule_type: String(item.commissionType || '').toUpperCase() === 'FIXED' ? 'fixed' : 'percentage',
      commission_config: item.commissionValue || 0,
      is_active: true,
      sort_order: index + 1,
      count_as_head: Boolean(item.isHeadcount)
    })),
    technicians: (pos.staff || []).map((row: any, index: number) => ({
      id: row.id,
      name: row.name,
      gender: row.gender || 'F',
      phone: row.phone || '',
      skills: row.skills || [],
      status: row.status || 'ONLINE',
      sortOrder: row.sortOrder || index + 1
    })),
    rooms: normalizeRoomRows(pos.rooms || []),
    customers: pos.customers || [],
    paymentMethods: PAYMENT_METHODS,
    menuItems: MENU_ITEMS,
    settings: {
      ...DEFAULT_SETTINGS,
      sstRate: pos.taxRate ?? DEFAULT_SETTINGS.sstRate
    },
    shift: toLegacyShift(pos.currentShift),
    orders: (pos.orderHistory || []).map((order) => toLegacyOrder(order)),
    vouchers: pos.vouchers || [],
    adjustments: [],
    recoveries: [],
    floorAssets: pos.layoutElements || [],
    online: true,
    loading: false,
    error: null
  };
}
