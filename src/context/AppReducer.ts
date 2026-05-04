
import { AppState, User, Service, Technician, Shift, SystemSettings, Room, Customer, Order, Voucher, CommissionAdjustment, Recovery, FloorAsset } from '../types';

export type AppAction =
  | { type: 'SET_USER'; payload: User | null }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ONLINE'; payload: boolean }
  | { type: 'UPDATE_SERVICES'; payload: Service[] }
  | { type: 'UPDATE_TECHNICIANS'; payload: Technician[] }
  | { type: 'UPDATE_ROOMS'; payload: Room[] }
  | { type: 'UPDATE_CUSTOMERS'; payload: Customer[] }
  | { type: 'SET_SHIFT'; payload: Shift | null }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<SystemSettings> }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'UPDATE_ORDERS'; payload: Order[] }
  | { type: 'UPDATE_VOUCHERS'; payload: Voucher[] }
  | { type: 'ADD_VOUCHER'; payload: Voucher }
  | { type: 'ADD_ORDER'; payload: Order }
  | { type: 'UPDATE_ADJUSTMENTS'; payload: CommissionAdjustment[] }
  | { type: 'UPDATE_RECOVERIES'; payload: Recovery[] }
  | { type: 'UPDATE_FLOOR_ASSETS'; payload: FloorAsset[] };

export default function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_USER':
      return { ...state, user: action.payload };
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_ONLINE':
      return { ...state, online: action.payload };
    case 'UPDATE_SERVICES':
      return { ...state, services: action.payload };
    case 'UPDATE_TECHNICIANS':
      return { ...state, technicians: action.payload };
    case 'UPDATE_ROOMS':
      return { ...state, rooms: action.payload };
    case 'UPDATE_CUSTOMERS':
      return { ...state, customers: action.payload };
    case 'SET_SHIFT':
      return { ...state, shift: action.payload };
    case 'UPDATE_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.payload } };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'UPDATE_ORDERS':
      return { ...state, orders: action.payload };
    case 'UPDATE_VOUCHERS':
      return { ...state, vouchers: action.payload };
    case 'ADD_VOUCHER':
      return { ...state, vouchers: [action.payload, ...state.vouchers] };
    case 'ADD_ORDER':
      return { ...state, orders: [action.payload, ...state.orders] };
    case 'UPDATE_ADJUSTMENTS':
      return { ...state, adjustments: action.payload };
    case 'UPDATE_RECOVERIES':
      return { ...state, recoveries: action.payload };
    case 'UPDATE_FLOOR_ASSETS':
      return { ...state, floorAssets: action.payload };
    default:
      return state;
  }
}
