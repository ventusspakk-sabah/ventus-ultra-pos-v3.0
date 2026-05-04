
export const INITIAL_ITEMS = [
  { id: '1', name: '全身按摩 (Full Body Massage)', price: 88, cat: '身體按摩', type: 'service', isHeadcount: true, commissionType: 'PERCENT', commissionValue: 35, requiredSkills: ['泰式按摩'] },
  { id: '2', name: '足底反射 (Foot Reflexology)', price: 68, cat: '足部護理', type: 'service', isHeadcount: true, commissionType: 'PERCENT', commissionValue: 30, requiredSkills: ['足底反射'] },
  { id: '3', name: '泰式古方 (Thai Massage)', price: 98, cat: '身體按摩', type: 'service', isHeadcount: true, commissionType: 'PERCENT', commissionValue: 40, requiredSkills: ['泰式按摩'] },
  { id: '4', name: '面部深層清潔 (Facial Cleanse)', price: 128, cat: '美容護理', type: 'service', isHeadcount: true, commissionType: 'FIXED', commissionValue: 45, requiredSkills: ['美容護理'] },
  { id: '5', name: '精油理療 (Aroma Therapy)', price: 148, cat: '身體按摩', type: 'service', isHeadcount: true, commissionType: 'PERCENT', commissionValue: 35, requiredSkills: ['精油理疗'] },
  { id: '6', name: '磨砂去角質 (Body Scrub)', price: 58, cat: '身體按摩', type: 'service', isHeadcount: true, commissionType: 'FIXED', commissionValue: 20 },
  { id: '7', name: '瓶裝礦泉水 (Mineral Water)', price: 2, cat: '零售', type: 'product', commissionType: 'PERCENT', commissionValue: 0 },
  { id: '8', name: '按摩精油 (Massage Oil)', price: 45, cat: '零售', type: 'product', commissionType: 'PERCENT', commissionValue: 5 },
];

import { UserRole } from '../types';

export const USERS: Record<string, { id: string; pin: string; name: string; role: UserRole; isManager: boolean }> = {
  '8888': { id: 'U-8888', pin: '8888', name: 'Super Owner', role: 'Owner', isManager: true },
  '7777': { id: 'U-7777', pin: '7777', name: 'Store Manager', role: 'Manager', isManager: true },
  '1111': { id: 'U-1111', pin: '1111', name: 'Main Cashier', role: 'Cashier', isManager: false },
  '2222': { id: 'U-2222', pin: '2222', name: 'Shift Admin', role: 'Admin', isManager: true }
};

export const INITIAL_ROOMS = [
  { id: 'R1', name: 'Room 01', status: 'VACANT', timer: null },
  { id: 'R2', name: 'Room 02', status: 'VACANT', timer: null },
  { id: 'R3', name: 'Room 03', status: 'OCCUPIED', timer: 45, type: 'M' },
  { id: 'R4', name: 'Room 04', status: 'CLEANING', timer: null },
  { id: 'R5', name: 'Room 05', status: 'VACANT', timer: null },
  { id: 'R6', name: 'Room 06', status: 'VACANT', timer: null }
];
