
import React, { createContext, useReducer, useContext, useEffect, ReactNode } from 'react';
import { AppState, Customer, PosOrder, PosShift, PosVoucher, Room, Service, Shift, Technician, User } from '../types';
import appReducer, { AppAction } from './AppReducer';
import { DEFAULT_SETTINGS, MENU_ITEMS, PAYMENT_METHODS } from '../constants';
import { usePos } from './PosContext';
import { buildLegacyAppStateFromPos, normalizeRoomRows } from '../lib/runtimeStateBridge';

interface AppContextType {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}

const initialState: AppState = {
  user: null,
  store: null,
  services: [
    { 
      id: 'S1', 
      name: 'Traditional Massage', 
      duration_minutes: 60, 
      price: 88, 
      category: 'Massage', 
      required_gender: 'both', 
      is_active: true, 
      sort_order: 1, 
      commission_rule_type: 'fixed', 
      commission_config: 20,
      modifiers: [
        { id: 'M1', name: 'Extra Strength', price_adjustment: 10, duration_adjustment: 0, description: 'Deep tissue focus' },
        { id: 'M2', name: 'Hot Oil', price_adjustment: 15, duration_adjustment: 0, description: 'Premium lavender oil' },
        { id: 'M3', name: 'Extend 30m', price_adjustment: 40, duration_adjustment: 30, description: 'Add 30 minutes' }
      ]
    },
    { id: 'S2', name: 'Aromatherapy Massage', duration_minutes: 90, price: 128, category: 'Massage', required_gender: 'both', is_active: true, sort_order: 2, commission_rule_type: 'percentage', commission_config: 25 },
    { id: 'S3', name: 'Foot Reflexology', duration_minutes: 45, price: 58, category: 'Massage', required_gender: 'both', is_active: true, sort_order: 3, commission_rule_type: 'fixed', commission_config: 15 },
    { id: 'S4', name: 'Whitening Facial', duration_minutes: 60, price: 158, category: 'Facial', required_gender: 'female', is_active: true, sort_order: 4, commission_rule_type: 'percentage', commission_config: 30 },
    { id: 'S5', name: 'Body Scrub', duration_minutes: 30, price: 48, category: 'Body Treatment', required_gender: 'both', is_active: true, sort_order: 5, commission_rule_type: 'fixed', commission_config: 10 },
    { id: 'S6', name: 'Hot Stone Therapy', duration_minutes: 120, price: 218, category: 'Massage', required_gender: 'both', is_active: true, sort_order: 6, commission_rule_type: 'percentage', commission_config: 30 },
  ],
  technicians: [
    { id: 'T1', name: 'Siti', gender: 'F', phone: '011-1111111', skills: ['Massage', 'Facial'], status: 'ONLINE', sortOrder: 1 },
    { id: 'T2', name: 'Ah Ming', gender: 'M', phone: '011-2222222', skills: ['Massage'], status: 'ONLINE', sortOrder: 2 },
    { id: 'T3', name: 'Rani', gender: 'F', phone: '011-3333333', skills: ['Massage', 'Body Treatment'], status: 'BUSY', sortOrder: 3 },
  ],
  rooms: [
    { id: 'R1', name: 'Lavender (M)', type: 'single', status: 'VACANT' },
    { id: 'R2', name: 'Jasmine (F)', type: 'single', status: 'VACANT' },
    { id: 'R3', name: 'VIP Suite', type: 'double', status: 'VACANT' },
  ],
  customers: [
    {
      id: 'C1',
      name: 'Jason Lim',
      phone: '012-3456789',
      points: 120,
      balance: 50.0,
      tier: 'Gold',
      total_spent: 500.0,
      created_at: new Date().toISOString(),
      type: 'Regular'
    }
  ],
  paymentMethods: PAYMENT_METHODS,
  menuItems: MENU_ITEMS,
  settings: DEFAULT_SETTINGS,
  shift: null,
  orders: [],
  vouchers: [],
  adjustments: [],
  recoveries: [],
  floorAssets: [],
  online: navigator.onLine,
  loading: false,
  error: null
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  useEffect(() => {
    const handleOnline = () => dispatch({ type: 'SET_ONLINE', payload: true });
    const handleOffline = () => dispatch({ type: 'SET_ONLINE', payload: false });

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial load from localStorage
    const loadFromStorage = (key: string, type: string) => {
      const saved = localStorage.getItem(key);
      if (saved) {
        dispatch({ type: type as any, payload: JSON.parse(saved) });
      }
    };

    loadFromStorage('ventus_user', 'SET_USER');
    loadFromStorage('ventus_shift', 'SET_SHIFT');
    loadFromStorage('ventus_services', 'UPDATE_SERVICES');
    loadFromStorage('ventus_orders', 'UPDATE_ORDERS');
    loadFromStorage('ventus_customers', 'UPDATE_CUSTOMERS');
    loadFromStorage('ventus_vouchers', 'UPDATE_VOUCHERS');
    loadFromStorage('ventus_settings', 'UPDATE_SETTINGS');

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Sync state to localStorage on changes
  useEffect(() => {
    localStorage.setItem('ventus_services', JSON.stringify(state.services));
    localStorage.setItem('ventus_orders', JSON.stringify(state.orders));
    localStorage.setItem('ventus_customers', JSON.stringify(state.customers));
    localStorage.setItem('ventus_vouchers', JSON.stringify(state.vouchers));
    localStorage.setItem('ventus_settings', JSON.stringify(state.settings));
  }, [state.services, state.orders, state.customers, state.vouchers, state.settings]);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context) return context;

  const pos = usePos();
  const state = buildLegacyAppStateFromPos({
    ...pos,
    rooms: normalizeRoomRows(pos.rooms || [])
  }) as AppState;

  const dispatch: React.Dispatch<AppAction> = (action) => {
    switch (action.type) {
      case 'UPDATE_CUSTOMERS':
        pos.setCustomers(action.payload as any[]);
        return;
      case 'UPDATE_ROOMS':
        pos.setRooms(normalizeRoomRows(action.payload as any[]));
        return;
      case 'UPDATE_VOUCHERS':
        pos.setVouchers(action.payload as PosVoucher[]);
        return;
      case 'UPDATE_ORDERS':
        pos.setOrderHistory(action.payload as PosOrder[]);
        return;
      case 'SET_SHIFT':
        pos.setCurrentShift(action.payload as PosShift | null);
        return;
      case 'SET_USER':
        pos.setCurrentUser(action.payload as any);
        return;
      default:
        return;
    }
  };

  return { state, dispatch };
}
