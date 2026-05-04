import React, { createContext, useContext, useState, useEffect } from 'react';
import { INITIAL_ROOMS, INITIAL_ITEMS, USERS } from '../modules/BusinessLogic';
import { attachDefaultStoreId } from '../lib/storeFacilityScope';
import { MoneyFlow, PosOrder, PosOrderStatus, PosPayment, PosShift, PosVoucher, User, UserRole } from '../types';
import { fetchCurrentShift, openShiftApi, closeShiftApi } from '../services/shiftApi';
import { fetchCustomers, saveCustomer } from '../services/customerApi';
import { createWithdrawalApi, listWithdrawalsApi } from '../services/withdrawalApi';
import { fetchCommissionSummary } from '../services/commissionApi';
import { mergeCommissionSummary, normalizeCustomerRow, normalizeShiftRow, normalizeWithdrawalVoucher } from '../lib/posMappers';
import { fetchCurrentSubscription } from '../services/subscriptionApi';
import { fetchMerchantEmployeesApi, fetchMerchantProfileApi } from '../services/identityApi';
import { getDefaultDutyStatus } from '../lib/dutyStatus';
import { buildReceiptVoucher, buildShiftVoucher } from '../lib/salesAudit';
import { getShiftClosePrecheck } from '../lib/shiftCloseGuard';
import {
  buildDefaultCommercialPolicy,
  buildDefaultCommercialSubscription,
  getStartupView
} from '../lib/commercialEntry';
import { ensureRoomLayoutDefaults } from '../lib/roomLayout';
import { normalizeRoomRows } from '../lib/runtimeStateBridge';

export type SchedulingDefaultView = 'APPT' | 'STAFF' | 'DASHBOARD';

interface PosContextType {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  setupCompleted: boolean;
  setSetupCompleted: (completed: boolean) => void;
  isShiftOpen: boolean;
  setIsShiftOpen: (open: boolean) => void;
  currentShift: PosShift | null;
  setCurrentShift: (shift: PosShift | null) => void;
  shifts: PosShift[];
  setShifts: React.Dispatch<React.SetStateAction<PosShift[]>>;
  
  items: any[];
  setItems: React.Dispatch<React.SetStateAction<any[]>>;
  staff: any[];
  setStaff: React.Dispatch<React.SetStateAction<any[]>>;
  customers: any[];
  setCustomers: React.Dispatch<React.SetStateAction<any[]>>;

  cart: any[];
  setCart: React.Dispatch<React.SetStateAction<any[]>>;
  rooms: any[];
  setRooms: React.Dispatch<React.SetStateAction<any[]>>;
  layoutElements: any[];
  setLayoutElements: React.Dispatch<React.SetStateAction<any[]>>;
  savedOrders: any[];
  setSavedOrders: React.Dispatch<React.SetStateAction<any[]>>;
  orderHistory: PosOrder[];
  setOrderHistory: React.Dispatch<React.SetStateAction<PosOrder[]>>;
  appointments: any[];
  setAppointments: React.Dispatch<React.SetStateAction<any[]>>;
  vouchers: PosVoucher[];
  setVouchers: React.Dispatch<React.SetStateAction<PosVoucher[]>>;
  moneyFlows: MoneyFlow[];
  setMoneyFlows: React.Dispatch<React.SetStateAction<MoneyFlow[]>>;

  stores: any[];
  setStores: React.Dispatch<React.SetStateAction<any[]>>;
  currentStore: any;
  setCurrentStore: (store: any) => void;
  inventory: any[];
  setInventory: React.Dispatch<React.SetStateAction<any[]>>;
  inventoryMovements: any[];
  setInventoryMovements: React.Dispatch<React.SetStateAction<any[]>>;
  coupons: any[];
  setCoupons: React.Dispatch<React.SetStateAction<any[]>>;
  notifications: any[];
  setNotifications: React.Dispatch<React.SetStateAction<any[]>>;
  auditLogs: any[];
  addAuditLog: (action: string, targetType: string, targetId: string, details?: any) => void;
  subscriptionInfo: any;
  setSubscriptionInfo: (v: any) => void;
  subscriptionPolicy: any;
  setSubscriptionPolicy: (v: any) => void;
  merchantProfile: any;
  setMerchantProfile: (v: any) => void;
  
  paxM: number; setPaxM: (n: number) => void;
  paxF: number; setPaxF: (n: number) => void;
  isDark: boolean; setIsDark: (dark: boolean) => void;
  taxRate: number; setTaxRate: (rate: number) => void;
  
  selectedCustomer: any | null;
  setSelectedCustomer: (c: any | null) => void;
  pointsUse: number;
  setPointsUse: (p: number) => void;
  schedulingDefaultView: SchedulingDefaultView;
  setSchedulingDefaultView: React.Dispatch<React.SetStateAction<SchedulingDefaultView>>;

  view: string;
  setView: (v: string) => void;
  overlay: string;
  setOverlay: (o: string) => void;
  payState: PosPayment;
  setPayState: React.Dispatch<React.SetStateAction<PosPayment>>;
  pendingOrderForAssign: PosOrder | null;
  setPendingOrderForAssign: (o: PosOrder | null) => void;

  completeOrder: (payload: any, existingOrderId?: string, manualCommissions?: any) => void;
  orderService: () => void;
  holdOrder: () => void;
  refundOrder: (orderId: string, managerPin?: string) => void;
  updateOrderStatus: (orderId: string, status: PosOrderStatus, additionalData?: any) => void;
  openShift: (initialCash: number) => void;
  closeShift: (actualCash: number, remark?: string) => boolean;
  withdrawCommission: (type: 'STAFF' | 'AGENT', id: string, amount: number, managerPin?: string) => void;
  addTherapist: (data: any) => void;
  addAgent: (data: any) => void;
  approveWithdrawal: (requestId: string, managerPin: string) => boolean;
}

const PosContext = createContext<PosContextType | undefined>(undefined);

const INITIAL_STORES = [
  { id: 'STORE-001', name: 'Ventus KL HQ', address: 'Bukit Bintang, KL', phone: '+60 3-1234 5678', sstReg: 'SST-12345-67890', logo: '🏮', theme: 'violet' },
  { id: 'STORE-002', name: 'Ventus PJ Branch', address: 'Damansara Utama, PJ', phone: '+60 3-8765 4321', sstReg: 'SST-54321-09876', logo: '🌸', theme: 'emerald' }
];

const normalizeStaffRows = (rows: any[] = []) =>
  rows.map((row: any) => ({
    ...row,
    dutyStatus: getDefaultDutyStatus(row?.dutyStatus)
  }));

const normalizeAppointments = (rows: any[] = []) =>
  rows.map((appt: any) => ({
    ...appt,
    assignedStaffId: appt?.assignedStaffId || null,
    assignedStaffName: appt?.assignedStaffName || null
  }));

const normalizeSchedulingDefaultView = (value?: string | null): SchedulingDefaultView => {
  if (value === 'STAFF' || value === 'DASHBOARD' || value === 'APPT') {
    return value;
  }

  return 'APPT';
};

export const PosProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDark, setIsDark] = useState(() => localStorage.getItem('isDark') === 'true');
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [setupCompleted, setSetupCompleted] = useState(
    () => localStorage.getItem('commercialSetupCompleted') === 'true'
  );
  
  const [stores, setStores] = useState<any[]>(() => {
    const saved = localStorage.getItem('stores');
    return saved ? JSON.parse(saved) : INITIAL_STORES;
  });
  const [currentStore, setCurrentStore] = useState(() => {
    const saved = localStorage.getItem('currentStore');
    return saved ? JSON.parse(saved) : INITIAL_STORES[0];
  });

  const [isShiftOpen, setIsShiftOpen] = useState(() => localStorage.getItem('isShiftOpen') === 'true');
  const [currentShift, setCurrentShift] = useState<PosShift | null>(() => {
    const saved = localStorage.getItem('currentShift');
    return saved ? JSON.parse(saved) : null;
  });
  const [shifts, setShifts] = useState<PosShift[]>(() => {
    const saved = localStorage.getItem('shifts');
    return saved ? JSON.parse(saved) : [];
  });

  const [items, setItems] = useState<any[]>(() => {
    const saved = localStorage.getItem('items');
    return saved ? JSON.parse(saved) : INITIAL_ITEMS;
  });
  const [staff, setStaff] = useState<any[]>(() => {
    const saved = localStorage.getItem('staff_list');
    const initialStaff = saved ? JSON.parse(saved) : [
      { id: 'S1', code: '001', name: 'Andy', gender: 'M', skills: ['泰式按摩', '足底反射'], wallet_balance: 0, count: 0 },
      { id: 'S2', code: '002', name: 'Bella', gender: 'F', skills: ['精油理疗', '美容護理'], wallet_balance: 0, count: 0 },
      { id: 'S3', code: '003', name: 'Charlie', gender: 'M', skills: ['泰式按摩'], wallet_balance: 0, count: 0 },
      { id: 'S4', code: '005', name: 'Diana', gender: 'F', skills: ['足底反射'], wallet_balance: 0, count: 0 }
    ];

    return normalizeStaffRows(initialStaff);
  });
  const [customers, setCustomers] = useState<any[]>(() => {
    const saved = localStorage.getItem('customers');
    return saved ? JSON.parse(saved) : [];
  });

  const [cart, setCart] = useState<any[]>([]);
  const [rooms, setRooms] = useState(() => {
    const saved = localStorage.getItem('rooms');
    const initialRooms = saved ? JSON.parse(saved) : INITIAL_ROOMS;
    return normalizeRoomRows(initialRooms).map((room: any) => ensureRoomLayoutDefaults(room));
  });
  const [layoutElements, setLayoutElements] = useState<any[]>(() => {
    const saved = localStorage.getItem('layoutElements');
    return saved ? JSON.parse(saved) : [];
  });
  const [savedOrders, setSavedOrders] = useState<any[]>(() => {
    const saved = localStorage.getItem('savedOrders');
    return saved ? JSON.parse(saved) : [];
  });
  const [orderHistory, setOrderHistory] = useState<PosOrder[]>(() => {
    const saved = localStorage.getItem('orderHistory');
    return saved ? JSON.parse(saved) : [];
  });
  const [appointments, setAppointments] = useState<any[]>(() => {
    const saved = localStorage.getItem('appointments');
    const initialAppointments = saved ? JSON.parse(saved) : [];
    return normalizeAppointments(initialAppointments);
  });
  const [vouchers, setVouchers] = useState<PosVoucher[]>(() => {
    const saved = localStorage.getItem('vouchers');
    return saved ? JSON.parse(saved) : [];
  });
  const [moneyFlows, setMoneyFlows] = useState<MoneyFlow[]>(() => {
    const saved = localStorage.getItem('moneyFlows');
    return saved ? JSON.parse(saved) : [];
  });

  const [inventory, setInventory] = useState<any[]>(() => {
    const saved = localStorage.getItem('inventory');
    return saved ? JSON.parse(saved) : [];
  });
  const [inventoryMovements, setInventoryMovements] = useState<any[]>(() => {
    const saved = localStorage.getItem('inventoryMovements');
    return saved ? JSON.parse(saved) : [];
  });
  const [coupons, setCoupons] = useState<any[]>(() => {
    const saved = localStorage.getItem('coupons');
    return saved ? JSON.parse(saved) : [];
  });
  const [notifications, setNotifications] = useState<any[]>(() => {
    const saved = localStorage.getItem('notifications');
    return saved ? JSON.parse(saved) : [];
  });
  const [subscriptionInfo, setSubscriptionInfo] = useState<any>(null);
  const [subscriptionPolicy, setSubscriptionPolicy] = useState<any>(null);
  const [merchantProfile, setMerchantProfile] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>(() => {
    const saved = localStorage.getItem('auditLogs');
    return saved ? JSON.parse(saved) : [];
  });

  const addAuditLog = (action: string, targetType: string, targetId: string, details?: any) => {
    const log = {
      id: `LOG-${Date.now()}`,
      userId: currentUser?.id || 'SYSTEM',
      userName: currentUser?.name || 'System',
      action,
      targetType,
      targetId,
      details,
      createdAt: new Date().toISOString()
    };
    setAuditLogs(prev => [log, ...prev].slice(0, 1000));
  };

  const [paxM, setPaxM] = useState(0);
  const [paxF, setPaxF] = useState(0);

  useEffect(() => {
    const m = cart.reduce((s, i) => s + (i.paxM || 0), 0);
    const f = cart.reduce((s, i) => s + (i.paxF || 0), 0);
    setPaxM(m);
    setPaxF(f);
  }, [cart]);

  const [taxRate, setTaxRate] = useState(0.06);
  const [selectedCustomer, setSelectedCustomer] = useState<any | null>(null);
  const [pointsUse, setPointsUse] = useState(0);
  const [schedulingDefaultView, setSchedulingDefaultView] = useState<SchedulingDefaultView>(() =>
    normalizeSchedulingDefaultView(localStorage.getItem('schedulingDefaultView'))
  );

  const [view, setView] = useState(() =>
    getStartupView({
      setupCompleted: localStorage.getItem('commercialSetupCompleted') === 'true',
      currentUser: null
    })
  );
  const [overlay, setOverlay] = useState('NONE');
  const [payState, setPayState] = useState<PosPayment>({ total: 0, paid: 0, balance: 0, lines: [] });
  const [pendingOrderForAssign, setPendingOrderForAssign] = useState<PosOrder | null>(null);

  const busyStaffIds = React.useMemo(() => {
    return orderHistory
      .filter(o => o.status === 'in_progress')
      .flatMap(o => o.items.flatMap((i: any) => i.assignedStaff || []))
      .map((s: any) => s.staffId);
  }, [orderHistory]);

  useEffect(() => {
    const defaultStoreId = stores?.[0]?.id;
    if (defaultStoreId) {
      setRooms((prev: any[]) => {
        const migrated = normalizeRoomRows(attachDefaultStoreId(prev, defaultStoreId)).map((room: any) => ensureRoomLayoutDefaults(room));
        return JSON.stringify(migrated) === JSON.stringify(prev) ? prev : migrated;
      });
      setLayoutElements((prev: any[]) => {
        const migrated = attachDefaultStoreId(prev, defaultStoreId);
        return JSON.stringify(migrated) === JSON.stringify(prev) ? prev : migrated;
      });
      setAppointments((prev: any[]) => {
        const migrated = normalizeAppointments(attachDefaultStoreId(prev, defaultStoreId));
        return JSON.stringify(migrated) === JSON.stringify(prev) ? prev : migrated;
      });
      setInventory((prev: any[]) => {
        const migrated = attachDefaultStoreId(prev, defaultStoreId);
        return JSON.stringify(migrated) === JSON.stringify(prev) ? prev : migrated;
      });
      setMoneyFlows((prev: MoneyFlow[]) => {
        const migrated = attachDefaultStoreId(prev, defaultStoreId);
        return JSON.stringify(migrated) === JSON.stringify(prev) ? prev : migrated;
      });
    }
  }, [stores]);

  useEffect(() => {
    localStorage.setItem('isDark', String(isDark));
    localStorage.setItem('commercialSetupCompleted', String(setupCompleted));
    localStorage.setItem('isShiftOpen', String(isShiftOpen));
    localStorage.setItem('currentShift', JSON.stringify(currentShift));
    localStorage.setItem('shifts', JSON.stringify(shifts));
    localStorage.setItem('items', JSON.stringify(items));
    localStorage.setItem('staff_list', JSON.stringify(staff));
    localStorage.setItem('customers', JSON.stringify(customers));
    localStorage.setItem('rooms', JSON.stringify(rooms));
    localStorage.setItem('layoutElements', JSON.stringify(layoutElements));
    localStorage.setItem('savedOrders', JSON.stringify(savedOrders));
    localStorage.setItem('orderHistory', JSON.stringify(orderHistory));
    localStorage.setItem('appointments', JSON.stringify(appointments));
    localStorage.setItem('vouchers', JSON.stringify(vouchers));
    localStorage.setItem('moneyFlows', JSON.stringify(moneyFlows));
    localStorage.setItem('stores', JSON.stringify(stores));
    localStorage.setItem('currentStore', JSON.stringify(currentStore));
    localStorage.setItem('inventory', JSON.stringify(inventory));
    localStorage.setItem('inventoryMovements', JSON.stringify(inventoryMovements));
    localStorage.setItem('coupons', JSON.stringify(coupons));
    localStorage.setItem('notifications', JSON.stringify(notifications));
    localStorage.setItem('auditLogs', JSON.stringify(auditLogs));
    localStorage.setItem('schedulingDefaultView', schedulingDefaultView);
  }, [isDark, setupCompleted, isShiftOpen, currentShift, shifts, items, staff, customers, rooms, layoutElements, savedOrders, orderHistory, appointments, vouchers, moneyFlows, stores, currentStore, inventory, inventoryMovements, coupons, notifications, auditLogs, schedulingDefaultView]);

  useEffect(() => {
    setView(getStartupView({ setupCompleted, currentUser }));
  }, [setupCompleted, currentUser]);

  useEffect(() => {
    if (!currentUser?.pin) return;
    void (async () => {
      try {
        const [shiftResp, customerResp, withdrawalResp, subscriptionResp, merchantResp, employeesResp] = await Promise.all([
          fetchCurrentShift(currentUser.pin),
          fetchCustomers(currentUser.pin),
          listWithdrawalsApi(currentUser.pin),
          fetchCurrentSubscription(currentUser.pin),
          fetchMerchantProfileApi(currentUser.pin),
          fetchMerchantEmployeesApi(currentUser.pin)
        ]);
        if (shiftResp?.success) {
          const s = shiftResp.data;
          setCurrentShift(s ? normalizeShiftRow(s) : null);
          setIsShiftOpen(Boolean(s));
        }
        if (customerResp?.success && Array.isArray(customerResp.data)) {
          const normalizedCustomers = customerResp.data.map((c: any) => normalizeCustomerRow(c));
          setCustomers(normalizedCustomers);
          try {
            const commissionResp = await fetchCommissionSummary(currentUser.pin);
            if (commissionResp?.success && Array.isArray(commissionResp.data)) {
              const merged = mergeCommissionSummary(staff, normalizedCustomers, commissionResp.data);
              setStaff(normalizeStaffRows(merged.staff));
              setCustomers(merged.customers);
            }
          } catch {
            // keep customer-only data
          }
        }
        if (withdrawalResp?.success && Array.isArray(withdrawalResp.data)) {
          const apiVouchers = withdrawalResp.data.map((x: any) => normalizeWithdrawalVoucher(x));
          setVouchers((prev) => {
            const nonWithdrawal = prev.filter((v: any) => v.type !== 'WTH');
            return [...apiVouchers, ...nonWithdrawal];
          });
        }
        if (subscriptionResp?.success) {
          setSubscriptionInfo(subscriptionResp.data?.subscription || null);
          setSubscriptionPolicy(subscriptionResp.data?.policy || null);
        }
        if (merchantResp?.success) {
          setMerchantProfile(merchantResp.data || null);
          if (Array.isArray(merchantResp.data?.stores) && merchantResp.data.stores.length > 0) {
            setStores(merchantResp.data.stores);
            setCurrentStore((prev: any) => merchantResp.data.stores.find((s: any) => s.id === prev?.id) || merchantResp.data.store || merchantResp.data.stores[0]);
          }
        }
        if (employeesResp?.success && Array.isArray(employeesResp.data) && employeesResp.data.length > 0) {
          setStaff(
            normalizeStaffRows(employeesResp.data.map((e: any) => ({
              ...e,
              gender: e.gender || 'F',
              phone: e.phone || '',
              nationality: e.nationality || 'Malaysian',
              status: e.status === 'inactive' ? 'inactive' : 'available',
              wallet_balance: Number(e.wallet_balance || 0),
              count: Number(e.count || 0)
            })))
          );
        }
      } catch {
        // keep local fallback
      }
    })();
  }, [currentUser?.pin]);

  useEffect(() => {
    if (!setupCompleted || !currentUser) return;
    setSubscriptionInfo((prev: any) => prev || buildDefaultCommercialSubscription());
    setSubscriptionPolicy((prev: any) => prev || buildDefaultCommercialPolicy());
  }, [setupCompleted, currentUser]);

  // Best-effort sync to local API (Express + SQLite). This keeps a durable copy of completed/voided orders.
  const syncOrderToServer = async (order: any) => {
    try {
      await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order)
      });
    } catch (e) {
      // Offline / API down should not block POS usage
      console.warn('Order sync failed:', e);
    }
  };

  const openShift = (initialCash: number) => {
    if (currentUser?.pin && currentUser?.id) {
      void (async () => {
        try {
          const resp = await openShiftApi(currentUser.pin, currentUser.id, initialCash);
          if (resp?.success) {
            const nextShift = {
              id: resp.data.id,
              startTime: new Date().toISOString(),
              initialCash,
              cashSales: 0,
              totalSales: 0,
              status: 'OPEN',
              operator: currentUser?.name || 'Admin'
            };
            setCurrentShift(nextShift);
            setIsShiftOpen(true);
            addAuditLog('SHIFT_OPEN', 'SHIFT', resp.data.id, { initialCash, source: 'api' });
          }
        } catch {
          const shift = {
            id: `SHFT-${Date.now()}`,
            startTime: new Date().toISOString(),
            initialCash,
            cashSales: 0,
            totalSales: 0,
            status: 'OPEN',
            operator: currentUser?.name || 'Admin'
          };
          setCurrentShift(shift);
          setIsShiftOpen(true);
          addAuditLog('SHIFT_OPEN', 'SHIFT', shift.id, { initialCash, source: 'local-fallback' });
        }
      })();
      return;
    }
    const shift = {
      id: `SHFT-${Date.now()}`,
      startTime: new Date().toISOString(),
      initialCash,
      cashSales: 0,
      totalSales: 0,
      status: 'OPEN',
      operator: currentUser?.name || 'Admin'
    };
    setCurrentShift(shift);
    setIsShiftOpen(true);
    addAuditLog('SHIFT_OPEN', 'SHIFT', shift.id, { initialCash });
  };

  const closeShift = (actualCash: number, remark?: string) => {
    if (!currentShift) return false;
    const precheck = getShiftClosePrecheck({
      currentShift,
      orderHistory,
      actualCash
    });
    if (!precheck.canClose) {
      alert(`暫時不能關班：${precheck.reasons.join('；')}`);
      return false;
    }
    const expectedCash = precheck.expectedCash;
    if (currentUser?.pin && currentShift?.id) {
      void (async () => {
        try {
          await closeShiftApi(currentUser.pin, currentShift.id, actualCash, expectedCash);
          const diff = actualCash - expectedCash;
          const finalShift = {
            ...currentShift,
            endTime: new Date().toISOString(),
            actualCash,
            diff,
            remark,
            status: 'CLOSED'
          };
          const voucher = buildShiftVoucher({
            shiftId: finalShift.id,
            operator: currentUser?.name || currentShift.operator || 'Admin',
            actualCash,
            voucherCount: vouchers.length,
            remark
          });
          setShifts(prev => [finalShift, ...prev]);
          setVouchers(prev => [voucher, ...prev]);
          setCurrentShift(null);
          setIsShiftOpen(false);
          addAuditLog('SHIFT_CLOSE', 'SHIFT', finalShift.id, { actualCash, diff: finalShift.diff, source: 'api' });
        } catch (e: any) {
          alert(e?.message || '關班失敗');
        }
      })();
      return true;
    }
    const diff = actualCash - expectedCash;
    const finalShift = {
      ...currentShift,
      endTime: new Date().toISOString(),
      actualCash,
      diff,
      remark,
      status: 'CLOSED'
    };

    const voucher = buildShiftVoucher({
      shiftId: finalShift.id,
      operator: currentUser?.name || currentShift.operator || 'Admin',
      actualCash,
      voucherCount: vouchers.length,
      remark
    });

    setShifts(prev => [finalShift, ...prev]);
    setVouchers(prev => [voucher, ...prev]);
    setCurrentShift(null);
    setIsShiftOpen(false);
    addAuditLog('SHIFT_CLOSE', 'SHIFT', finalShift.id, { actualCash, diff: finalShift.diff });
    return true;
  };

  const orderService = () => {
    if (cart.length === 0) return;
    const newOrder = {
      id: `ORD-${Date.now()}`,
      orderNumber: `TX-${Date.now().toString().slice(-6)}`,
      items: [...cart],
      subtotal: cart.reduce((s, i) => s + i.price * i.qty, 0),
      tax: cart.reduce((s, i) => s + i.price * i.qty, 0) * taxRate,
      grandTotal: cart.reduce((s, i) => s + i.price * i.qty, 0) * (1 + taxRate),
      status: 'pending_room' as const,
      timestamp: new Date().toISOString(),
      staff: currentUser?.name || 'Cashier',
      customerName: selectedCustomer?.name || 'Walk-in',
      customerId: selectedCustomer?.id || null,
      pax: { m: paxM, f: paxF }
    };
    setOrderHistory(prev => [newOrder, ...prev]);
    setCart([]);
    setSelectedCustomer(null);
    addAuditLog('ORDER_CREATED', 'ORDER', newOrder.id);
  };

  const holdOrder = () => {
    if (cart.length === 0) return;
    const draft = {
      id: `DRFT-${Date.now()}`,
      items: [...cart],
      customer: selectedCustomer,
      timestamp: new Date().toISOString(),
      staff: currentUser?.name || 'Cashier',
      pax: { m: paxM, f: paxF }
    };
    setSavedOrders(prev => [...prev, draft]);
    setCart([]);
    setSelectedCustomer(null);
    addAuditLog('ORDER_HELD', 'DRAFT', draft.id);
  };

  const updateOrderStatus = (orderId: string, status: PosOrderStatus, additionalData?: any) => {
    const { roomId, staffAssignments, ...rest } = additionalData || {};
    
    // Check for staff overlap if assigning in_progress
    if (status === 'in_progress' && staffAssignments) {
      const busyStaff = orderHistory
        .filter(o => o.status === 'in_progress' && o.id !== orderId)
        .flatMap(o => o.items.flatMap((i: any) => i.assignedStaff || []))
        .map((s: any) => s.staffId);
      
      const newStaffIds = staffAssignments.flatMap((a: any) => a.staff.map((s: any) => s.staffId));
      const overlap = newStaffIds.find((id: string) => busyStaff.includes(id));
      if (overlap) {
        const sName = staff.find(s => s.id === overlap)?.name || overlap;
        alert(`技師 ${sName} 正處於忙碌狀態。`);
        return;
      }
    }

    setOrderHistory(prev => prev.map(o => {
      if (o.id === orderId) {
        let updatedItems = [...o.items];
        if (staffAssignments) {
          updatedItems = updatedItems.map(item => {
            const assignment = staffAssignments.find((a: any) => a.itemId === item.id);
            return assignment ? { ...item, assignedStaff: assignment.staff } : item;
          });
        }
        return { 
          ...o, status, ...rest, roomId: roomId || o.roomId, items: updatedItems,
          serviceStartTime: status === 'in_progress' ? new Date().toISOString() : o.serviceStartTime
        };
      }
      return o;
    }));
    
    if (roomId) {
      setRooms(prev => prev.map(r => r.id === roomId ? { ...r, status: 'OCCUPIED', currentOrderId: orderId } : r));
    }
  };

  const completeOrder = (paymentData: any, existingOrderId?: string, manualCommissions?: any) => {
    const orderToComplete = existingOrderId ? orderHistory.find(o => o.id === existingOrderId) : null;
    const subtotal = orderToComplete ? orderToComplete.subtotal : cart.reduce((s, i) => s + i.price * i.qty, 0);
    const tax = orderToComplete ? orderToComplete.tax : subtotal * taxRate;
    const discount = pointsUse / 100;
    const grandTotal = Math.max(0, subtotal + tax - discount);

    const finalizedOrder = {
      ...(orderToComplete || {
        id: `ORD-${Date.now()}`,
        items: [...cart],
        subtotal, tax,
        pax: { m: paxM, f: paxF },
        timestamp: new Date().toISOString(),
        customerName: selectedCustomer?.name || 'Walk-in'
      }),
      staff: currentUser?.name || 'Cashier',
      pointsDiscount: discount,
      grandTotal,
      payment: paymentData,
      status: 'paid' as const,
      completedAt: new Date().toISOString(),
      manualCommissions // Store for history/audit
    };

    const voucher = buildReceiptVoucher({
      finalizedOrder: finalizedOrder as PosOrder,
      currentUserName: currentUser?.name || 'Cashier',
      voucherCount: vouchers.length
    });

    setVouchers(prev => [voucher, ...prev]);
    
    // Process commissions
    let staffUpdates: Record<string, number> = {};
    
    if (manualCommissions) {
      // Use manual overrides if provided
      staffUpdates = manualCommissions;
    } else {
      // Auto-calculate
      staffUpdates = finalizedOrder.items.reduce((acc: any, item: any) => {
        const calculateItemComm = (sId: string) => {
          const sObj = staff.find(st => st.id === sId);
          const masterItem = items.find(mi => mi.id === item.id) || item;
          if (sObj?.useOverride) {
            const type = sObj.commissionType || 'PERCENT';
            if (type === 'TIERED') {
              const tiers = sObj.tiers || [];
              const matchingTier = tiers.find((t: any) => item.price >= t.min && item.price <= t.max);
              if (matchingTier) {
                return matchingTier.type === 'PERCENT' ? (item.price * (matchingTier.value / 100)) : matchingTier.value;
              }
              return 0;
            }
            const val = sObj.commissionValue || 0;
            return type === 'PERCENT' ? (item.price * (val / 100)) : val;
          }
          const commType = masterItem.commissionType || 'PERCENT';
          const commValue = masterItem.commissionValue || 0;
          return commType === 'PERCENT' ? (item.price * (commValue / 100)) : commValue;
        };

        if (item.assignedStaff) {
          item.assignedStaff.forEach((s: any) => {
            const baseComm = calculateItemComm(s.staffId);
            const splitRatio = s.split ? (s.split / 100) : (1 / item.assignedStaff.length);
            acc[s.staffId] = (acc[s.staffId] || 0) + (baseComm * splitRatio);
          });
        }
        return acc;
      }, {});
    }

    setStaff(prev => prev.map(s => staffUpdates[s.id] !== undefined ? { ...s, count: (s.count || 0) + 1, wallet_balance: (s.wallet_balance || 0) + staffUpdates[s.id] } : s));
    // Store computed commissions on the order (for later audits/refunds)
    (finalizedOrder as any).staffCommissions = staffUpdates;
    
    // Agent Commission Logic
    let agentId: string | null = null;
    let agentComm = 0;
    if (selectedCustomer && selectedCustomer.referredById) {
      const agent = customers.find(c => c.id === selectedCustomer.referredById);
      if (agent && agent.type === 'Agent') {
        const rate = agent.agent_commission_rate || 0;
        agentId = agent.id;
        agentComm = (finalizedOrder.subtotal || 0) * rate;
        if (agentComm > 0) {
          setCustomers(prev => prev.map(c => c.id === agent.id ? { ...c, wallet_balance: (c.wallet_balance || 0) + agentComm } : c));
          addAuditLog('COMMISSION_RECORDED', 'AGENT', agent.id, { amount: agentComm, orderId: finalizedOrder.id });
        }
      }
    }
    (finalizedOrder as any).agentId = agentId;
    (finalizedOrder as any).agentCommission = agentComm;

    // VIP Wallet Deduction Logic
    const walletAmt = paymentData.lines.filter((l: any) => l.method === 'WALLET').reduce((s: any, l: any) => s + l.amt, 0);
    if (walletAmt > 0 && selectedCustomer) {
      setCustomers(prev => prev.map(c => c.id === selectedCustomer.id ? { ...c, wallet_balance: (c.wallet_balance || 0) - walletAmt } : c));
      addAuditLog('WALLET_PAYMENT', 'CUSTOMER', selectedCustomer.id, { amount: walletAmt, orderId: finalizedOrder.id });
    }
    (finalizedOrder as any).walletPayment = walletAmt;
    (finalizedOrder as any).customerId = (finalizedOrder as any).customerId || selectedCustomer?.id || null;

    if (currentShift) {
        const cashAmt = paymentData.lines.filter((l: any) => l.method === 'CASH').reduce((s: any, l: any) => s + l.amt, 0);
        setCurrentShift({ ...currentShift, cashSales: (currentShift.cashSales || 0) + cashAmt, totalSales: (currentShift.totalSales || 0) + grandTotal });
    }

    if (existingOrderId) {
      setOrderHistory(prev => prev.map(o => o.id === existingOrderId ? finalizedOrder : o));
      const room = rooms.find(r => r.currentOrderId === existingOrderId);
      if (room) setRooms(prev => prev.map(r => r.id === room.id ? { ...r, status: 'CLEANING', currentOrderId: null } : r));
    } else {
      setOrderHistory(prev => [finalizedOrder, ...prev]);
    }

    addAuditLog('SALE_COMPLETE', 'ORDER', finalizedOrder.id, { total: grandTotal });
    setCart([]);
    setSelectedCustomer(null);
    setPointsUse(0);

    // Sync the finalized order to server storage + create Receipt voucher (Loyverse-style)
    void (async () => {
      await syncOrderToServer(finalizedOrder);
      try {
        const resp = await fetch('/api/receipts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-user-pin': currentUser?.pin || ''
          },
          body: JSON.stringify({
            idempotencyKey: `pay-${finalizedOrder.id}`,
            orderId: finalizedOrder.id,
            payments: paymentData?.lines || [],
            storeId: currentStore?.id || null
          })
        });
        const json = await resp.json();
        if (json?.success && json?.data?.id) {
          setOrderHistory((prev) =>
            prev.map((o) => (o.id === finalizedOrder.id ? { ...(o as any), receiptId: json.data.id } : o))
          );
          addAuditLog('RECEIPT_CREATED', 'RECEIPT', json.data.id, { orderId: finalizedOrder.id });
        } else {
          console.warn('Receipt create failed:', json?.message || json);
        }
      } catch (e) {
        console.warn('Receipt create failed (offline ok):', e);
      }
    })();
  };

  const refundOrder = (orderId: string, managerPin?: string) => {
    const order = orderHistory.find(o => o.id === orderId);
    if (!order || order.status === 'voided') return;

    // Reverse staff commissions if we have them
    const staffComms: Record<string, number> | undefined = (order as any).staffCommissions || (order as any).manualCommissions;
    if (staffComms) {
      setStaff(prev => prev.map(s => {
        const amt = staffComms[s.id];
        if (amt === undefined) return s;
        return {
          ...s,
          count: Math.max(0, (s.count || 0) - 1),
          wallet_balance: (s.wallet_balance || 0) - amt
        };
      }));
    }

    // Reverse agent commission if recorded
    const agentId: string | null = (order as any).agentId || null;
    const agentComm: number = (order as any).agentCommission || 0;
    if (agentId && agentComm > 0) {
      setCustomers(prev => prev.map(c => c.id === agentId ? { ...c, wallet_balance: (c.wallet_balance || 0) - agentComm } : c));
      addAuditLog('COMMISSION_REVERSED', 'AGENT', agentId, { amount: agentComm, orderId });
    }

    // Refund wallet payment back to customer wallet (if used)
    const walletPayment: number = (order as any).walletPayment || 0;
    const customerId: string | null = (order as any).customerId || null;
    if (walletPayment > 0 && customerId) {
      setCustomers(prev => prev.map(c => c.id === customerId ? { ...c, wallet_balance: (c.wallet_balance || 0) + walletPayment } : c));
      addAuditLog('WALLET_REFUND', 'CUSTOMER', customerId, { amount: walletPayment, orderId });
    }

    // Adjust current shift totals (best-effort; only affects currently open shift)
    if (currentShift && (order as any).payment?.lines) {
      const cashAmt = (order as any).payment.lines
        .filter((l: any) => l.method === 'CASH')
        .reduce((s: number, l: any) => s + (l.amt || 0), 0);
      setCurrentShift({
        ...currentShift,
        cashSales: Math.max(0, (currentShift.cashSales || 0) - cashAmt),
        totalSales: Math.max(0, (currentShift.totalSales || 0) - ((order as any).grandTotal || 0))
      });
    }

    // Create a refund voucher record
    const dateStr = new Date().toISOString().split('T')[0].replace(/-/g, '');
    const seq = (vouchers.length + 1).toString().padStart(3, '0');
    const refundVoucher = {
      id: `VCH-RFD-${Date.now()}`,
      number: `RFD-${dateStr}-${seq}`,
      type: 'RFD',
      amount: (order as any).grandTotal || 0,
      note: `Refund: ${(order as any).customerName || 'Walk-in'}`,
      timestamp: new Date().toISOString(),
      operator: currentUser?.name || 'Cashier',
      relatedOrderId: orderId
    };
    setVouchers(prev => [refundVoucher, ...prev]);

    setOrderHistory(prev => prev.map(o => o.id === orderId ? { ...o, status: 'voided', voidedAt: new Date().toISOString() } : o));
    addAuditLog('ORDER_REFUND', 'ORDER', orderId, { amount: (order as any).grandTotal || 0 });

    void (async () => {
      await syncOrderToServer({ ...(order as any), status: 'voided', voidedAt: new Date().toISOString() });
      try {
        const receiptId = (order as any).receiptId;
        if (!receiptId) return;
        const resp = await fetch('/api/refunds', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-user-pin': managerPin || currentUser?.pin || ''
          },
          body: JSON.stringify({
            idempotencyKey: `refund-${receiptId}`,
            receiptId,
            reason: 'POS Refund'
          })
        });
        const json = await resp.json();
        if (!json?.success) {
          console.warn('Refund API failed:', json?.message || json);
        } else {
          addAuditLog('REFUND_RECEIPT_CREATED', 'REFUND', json.data.id, { receiptId });
        }
      } catch (e) {
        console.warn('Refund API failed (offline ok):', e);
      }
    })();
  };

  const addTherapist = (data: any) => {
    const newStaff = {
      ...data,
      id: `T-${Date.now()}`,
      wallet_balance: data.initialWallet || 0,
      status: data.status || 'available',
      count: 0
    };
    setStaff(prev => [...prev, newStaff]);
    addAuditLog('CREATE_STAFF', 'STAFF', newStaff.id, { name: data.name });
  };

  const addAgent = (data: any) => {
    const nextAgent = {
      ...data,
      id: `A-${Date.now()}`,
      wallet_balance: 0,
      type: 'Agent'
    };
    setCustomers(prev => [...prev, nextAgent]);
    if (currentUser?.pin) {
      void saveCustomer(currentUser.pin, {
        id: nextAgent.id,
        name: nextAgent.name,
        phone: nextAgent.phone,
        email: nextAgent.email,
        wallet_balance: nextAgent.wallet_balance || 0,
        points_balance: nextAgent.points || 0,
        referred_by: null,
        is_agent: 1
      }).catch(() => {});
    }
  };

  const withdrawCommission = (type: 'STAFF' | 'AGENT', id: string, amount: number, managerPin?: string) => {
    const target = type === 'STAFF' ? staff.find((s: any) => s.id === id) : customers.find((c: any) => c.id === id);
    if (!target) return;

    const dateStr = new Date().toISOString().split('T')[0].replace(/-/g, '');
    const seq = (vouchers.length + 1).toString().padStart(3, '0');
    const newVoucher = {
      id: `VCH-WTH-${Date.now()}`,
      number: `WTH-${dateStr}-${seq}`,
      type: 'WTH' as const,
      recipientType: type === 'STAFF' ? 'therapist' : 'agent',
      recipientId: id,
      recipientName: target.name,
      amount: amount,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      operator: currentUser?.name || 'Cashier'
    };
    setVouchers(prev => [newVoucher, ...prev]);
    if (currentUser?.pin) {
      void createWithdrawalApi(currentUser.pin, {
        userId: id,
        userType: type === 'STAFF' ? 'staff' : 'agent',
        amount,
        paymentMethod: 'cash',
        accountInfo: '',
        remarks: `Created from POS by ${currentUser?.name || 'Cashier'}`,
        managerPin: managerPin || null,
        operatorId: currentUser?.id || null
      }).catch(() => {});
    }
    if (managerPin) approveWithdrawal(newVoucher.id, managerPin);
  };

  const approveWithdrawal = (requestId: string, managerPin: string) => {
    const user = Object.values(USERS).find(u => u.pin === managerPin && (u.role === 'Admin' || u.role === 'Manager' || u.isManager));
    if (!user) { alert("Invalid PIN"); return false; }

    const req = vouchers.find(v => v.id === requestId);
    if (!req) return false;

    if (req.recipientType === 'therapist') {
      setStaff(prev => prev.map(s => s.id === req.recipientId ? { ...s, wallet_balance: (s.wallet_balance || 0) - req.amount } : s));
    } else {
      setCustomers(prev => prev.map(c => c.id === req.recipientId ? { ...c, wallet_balance: (c.wallet_balance || 0) - req.amount } : c));
    }

    setVouchers(prev => prev.map(v => v.id === requestId ? { ...v, status: 'APPROVED', approvedBy: user.name } : v));
    return true;
  };

  return (
    <PosContext.Provider value={{
      currentUser, setCurrentUser,
      setupCompleted, setSetupCompleted,
      isShiftOpen, setIsShiftOpen,
      currentShift, setCurrentShift,
      shifts, setShifts,
      items, setItems,
      staff, setStaff,
      customers, setCustomers,
      cart, setCart,
      rooms, setRooms,
      layoutElements, setLayoutElements,
      savedOrders, setSavedOrders,
      orderHistory, setOrderHistory,
      appointments, setAppointments,
      moneyFlows, setMoneyFlows,
      paxM, setPaxM,
      paxF, setPaxF,
      isDark, setIsDark,
      taxRate, setTaxRate,
      selectedCustomer, setSelectedCustomer,
      pointsUse, setPointsUse,
      schedulingDefaultView, setSchedulingDefaultView,
      view, setView,
      overlay, setOverlay,
      payState, setPayState,
      pendingOrderForAssign, setPendingOrderForAssign,
      completeOrder,
      orderService,
      holdOrder,
      updateOrderStatus,
      refundOrder,
      vouchers, setVouchers,
      stores, setStores,
      currentStore, setCurrentStore,
      inventory, setInventory,
      inventoryMovements, setInventoryMovements,
      coupons, setCoupons,
      notifications, setNotifications,
      auditLogs, addAuditLog,
      subscriptionInfo, setSubscriptionInfo,
      subscriptionPolicy, setSubscriptionPolicy,
      merchantProfile, setMerchantProfile,
      busyStaffIds,
      addTherapist, addAgent, withdrawCommission, approveWithdrawal,
      openShift, closeShift
    }}>
      {children}
    </PosContext.Provider>
  );
};

export const usePos = () => {
  const context = useContext(PosContext);
  if (!context) throw new Error("usePos must be used within a PosProvider");
  return context;
};
