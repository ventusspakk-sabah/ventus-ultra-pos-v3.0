
import Dexie, { Table } from 'dexie';
import { Order, Service, Technician, Room, Customer } from '../types';

export interface OfflineOrder extends Order {
  synced: boolean;
  sync_error?: string;
}

export interface DraftCart {
  id: string;
  name: string;
  items: any[];
  customer_name?: string;
  created_at: string;
  updated_at: string;
}

class VentusDB extends Dexie {
  orders!: Table<OfflineOrder>;
  drafts!: Table<DraftCart>;
  services!: Table<Service>;
  technicians!: Table<Technician>;
  rooms!: Table<Room>;
  customers!: Table<Customer>;

  constructor() {
    super('VentusUltraDB');
    this.version(1).stores({
      orders: '++id, &order_no, synced, created_at',
      drafts: '&id, created_at',
      services: '&id, category',
      technicians: '&id, status',
      rooms: '&id, status',
      customers: '&id, phone'
    });
  }
}

export const db = new VentusDB();

export const offlineOrderManager = {
  async saveOrder(order: Order): Promise<string> {
    const id = await db.orders.add({
      ...order,
      synced: false,
      created_at: new Date().toISOString()
    } as OfflineOrder);
    return id.toString();
  },

  async getUnsyncedOrders(): Promise<OfflineOrder[]> {
    return await db.orders.where('synced').equals(0).toArray();
  },

  async markSynced(orderId: number): Promise<void> {
    await db.orders.update(orderId, { synced: true });
  }
};
