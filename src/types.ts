
export type UserRole = 'Owner' | 'Admin' | 'Manager' | 'Cashier' | 'Therapist';

export interface User {
  id: string;
  name: string;
  phone?: string;
  role: UserRole;
  store_id?: string;
  pin: string;
  isManager: boolean;
}

export type OrderStatus = 'pending_room' | 'in_progress' | 'completed' | 'paid' | 'voided' | 'pending' | 'assigned' | 'cancelled' | 'tab';

export interface Voucher {
  id: string;
  number: string;
  type: 'REC' | 'RFD' | 'COM' | 'WTH' | 'TOP' | 'CRD' | 'STL' | 'SHF' | 'EXP';
  amount: number;
  note: string;
  timestamp: string;
  operator: string;
}

export type MoneyFlowType = 'PAY_IN' | 'PAYOUT';
export type MoneyFlowPaymentStatus = 'UNPAID' | 'PARTIAL' | 'PAID' | 'REFUNDING' | 'REFUNDED' | 'VOIDED';
export type MoneyFlowVerificationStatus = 'PENDING' | 'MATCHED' | 'MISMATCH' | 'NEEDS_REVIEW';

export interface MoneyFlowAttachment {
  id: string;
  name: string;
  mimeType?: string;
  size?: number;
  uploadedAt?: string;
}

export interface MoneyFlow {
  id: string;
  type: MoneyFlowType;
  category: string;
  amount: number;
  paymentStatus: MoneyFlowPaymentStatus;
  payerName: string;
  payeeName: string;
  referenceNo: string;
  note: string;
  paidAt?: string | null;
  attachments: MoneyFlowAttachment[];
  createdAt: string;
  createdBy: string;
  createdById?: string;
  store_id?: string | null;
  storeName?: string;
  verificationStatus: MoneyFlowVerificationStatus;
  verificationNotes: string[];
  detectedAmount?: number | null;
  detectedReference?: string;
  detectedDate?: string | null;
}

export type CommissionType = 'fixed' | 'percentage' | 'tiered';

export interface Modifier {
  id: string;
  name: string;
  price_adjustment: number;
  duration_adjustment: number;
  required_skills?: string[];
  description?: string;
}

export interface Service {
  id: string;
  name: string;
  duration_minutes: number;
  price: number;
  category: string;
  required_skills?: string[];
  required_gender?: 'male' | 'female' | 'both';
  image_url?: string;
  commission_rule_type: CommissionType;
  commission_config: any;
  is_active: boolean;
  sort_order: number;
  count_as_head?: boolean;
  modifiers?: Modifier[];
}

export interface CartItem {
  id: string;
  service_id: string;
  service_name: string;
  price: number;
  quantity: number;
  female_count: number;
  male_count: number;
  count_as_head: boolean; // Added to CartItem
  subtotal: number;
  discount_type?: 'percentage' | 'fixed';
  discount_value?: number;
  assigned_technician_ids?: string[];
  room_id?: string;
  notes?: string;
  selected_modifiers?: Modifier[];
}

export type PaymentStatus = 'unpaid' | 'paid' | 'refunded' | 'partial_refunded';

export type PosOrderStatus = 'pending_room' | 'in_progress' | 'completed' | 'paid' | 'voided';

export interface PosPaymentLine {
  method: string;
  amt: number;
  reference?: string;
}

export interface PosPayment {
  total: number;
  paid: number;
  balance: number;
  lines: PosPaymentLine[];
}

export interface PosOrderItem {
  id: string;
  name?: string;
  qty: number;
  price: number;
  paxM?: number;
  paxF?: number;
  type?: string;
  isHeadcount?: boolean;
  assignedStaff?: Array<{
    staffId: string;
    name?: string;
    split?: number;
  }>;
}

export interface PosOrder {
  id: string;
  orderNumber?: string;
  items: PosOrderItem[];
  subtotal: number;
  tax: number;
  grandTotal: number;
  status: PosOrderStatus;
  timestamp: string;
  staff?: string;
  customerName: string;
  customerId?: string | null;
  pax?: { m: number; f: number };
  roomId?: string | null;
  serviceStartTime?: string;
  completedAt?: string;
  pointsDiscount?: number;
  payment?: PosPayment;
  manualCommissions?: Record<string, number>;
  staffCommissions?: Record<string, number>;
  agentId?: string | null;
  agentCommission?: number;
  walletPayment?: number;
  receiptId?: string;
  store_id?: string | null;
}

export interface PosShift {
  id: string;
  startTime: string;
  initialCash: number;
  cashSales: number;
  totalSales: number;
  status: 'OPEN' | 'CLOSED';
  operator: string;
  endTime?: string;
  actualCash?: number;
  expectedCash?: number;
  diff?: number;
  remark?: string;
}

export interface PosVoucher {
  id: string;
  number: string;
  type: Voucher['type'];
  amount: number;
  note: string;
  timestamp: string;
  operator: string;
  status?: string;
  relatedOrderId?: string;
  recipientType?: string;
  recipientId?: string;
  recipientName?: string;
  createdAt?: string;
  approvedBy?: string;
}

export interface Order {
  id: string;
  order_no: string;
  customer_name: string;
  customer_phone?: string;
  customer_id?: string;
  items: CartItem[];
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  final_amount: number;
  payment_methods: Array<{ method: string; amount: number }>;
  change: number;
  status: OrderStatus;
  payment_status: PaymentStatus;
  shift_id?: string;
  created_at: string;
  completed_at?: string;
  synced: boolean;
  therapists?: Array<{
    id: string;
    name: string;
    assignedComm: number;
    assignedTime: number;
    expectedEndTime?: string;
  }>;
  commission_assigned?: boolean;
  is_void?: boolean;
  refund_amount?: number;
  refund_id?: string;
  refund_reason?: string;
}

export interface Technician {
  id: string;
  name: string;
  code?: string;
  gender: 'F' | 'M';
  phone: string;
  nric?: string;
  startDate?: string;
  email?: string;
  address?: string;
  skills: string[];
  status: 'ONLINE' | 'OFFLINE' | 'BUSY';
  sortOrder: number;
  useOverride?: boolean;
  commissionType?: 'FIXED' | 'PERCENT';
  commissionValue?: number;
  hourlyRate?: number;
  balance?: number;
  active?: boolean;
  pin?: string;
  notes?: string;
}

export interface Room {
  id: string;
  name: string;
  type: 'single' | 'double' | 'vip';
  status: 'VACANT' | 'OCCUPIED' | 'CLEANING';
}

export interface Shift {
  id: string;
  cashier_id: string;
  cashier_name: string;
  store_id: string;
  opened_at: string;
  closed_at?: string;
  opening_cash: number;
  closing_cash?: number;
  expected_closing_cash?: number;
  status: 'open' | 'closed';
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  nric?: string;
  gender?: 'M' | 'F';
  dob?: string;
  address?: string;
  preferences?: string;
  points: number;
  balance: number;
  tier: 'Standard' | 'Silver' | 'Gold' | 'Platinum';
  total_spent: number;
  created_at: string;
  is_blacklisted?: boolean;
  type?: 'Regular' | 'Agent';
  agent_commission_rate?: number;
  pending_commission?: number;
  referredById?: string;
  creditLimit?: number;
  creditLimitEnabled?: boolean;
  notes?: string;
  debts?: Array<{
    id: string;
    amount: number;
    paid: number;
    timestamp: string;
    description: string;
  }>;
}

export interface PaymentMethod {
  id: string;
  name: string;
  icon: string;
  enabled: boolean;
  requires_reference?: boolean;
}

export interface SystemSettings {
  businessName: string;
  businessAddress: string;
  phone: string;
  sstRate: number;
  sstNumber: string;
  warningHours: number;
  strictHeadcount: boolean;
  insufficientTechAction: 'reject' | 'force' | 'prompt';
  assignmentStrategy: 'shift_order' | 'round_robin' | 'least_busy';
  auto_print: boolean;
  auto_assign: boolean;
  currency: string;
  admin_pin: string;
  features: {
    enableStrictAudit: boolean;
    enableVirtualKeyboard: boolean;
  };
  printSettings: {
    activeTemplate: 'standard' | 'minimalist' | 'internal';
    paperWidth: '80mm' | '58mm';
    footerText: string;
  };
}

export interface MenuItem {
  id: string;
  label: string;
  icon: string;
  path: string;
  enabled: boolean;
  sortOrder: number;
}

export interface FloorAsset {
  id: string;
  type: 'room' | 'wall' | 'bed' | 'sofa' | 'plant';
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
  capacity?: number;
}

export interface CommissionAdjustment {
  id: string;
  staff_id: string;
  staff_name: string;
  type: 'bonus' | 'penalty';
  amount: number;
  reason: string;
  timestamp: string;
  operator: string;
}

export interface Recovery {
  id: string;
  type: 'frozen';
  staff_id: string;
  staff_name: string;
  order_id: string;
  amount: number;
  reason: string;
  timestamp: string;
  status: 'pending_review' | 'deducted' | 'released';
}

export interface AppState {
  user: User | null;
  store: any;
  services: Service[];
  technicians: Technician[];
  rooms: Room[];
  customers: Customer[];
  paymentMethods: PaymentMethod[];
  menuItems: MenuItem[];
  settings: SystemSettings;
  shift: Shift | null;
  orders: Order[];
  vouchers: Voucher[];
  adjustments: CommissionAdjustment[];
  recoveries: Recovery[];
  floorAssets: FloorAsset[];
  online: boolean;
  loading: boolean;
  error: string | null;
}
