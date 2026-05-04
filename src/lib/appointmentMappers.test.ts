import { describe, expect, it } from 'vitest';
import { appointmentToPendingOrder } from './appointmentMappers';

describe('appointmentMappers', () => {
  it('預約轉待處理訂單時應保留 store_id', () => {
    const appt = {
      id: 'AP-1',
      name: 'Alice',
      pax: '2',
      time: '15:00',
      store_id: 'STORE-002'
    };

    const order = appointmentToPendingOrder(appt as any);
    expect(order.customerName).toBe('Alice');
    expect(order.status).toBe('pending_room');
    expect(order.store_id).toBe('STORE-002');
  });

  it('預約轉待處理訂單時應保留 pax 供前台摘要使用', () => {
    const appt = {
      id: 'AP-2',
      name: 'Bella',
      pax: '3',
      time: '18:30',
      store_id: 'STORE-001'
    };

    const order = appointmentToPendingOrder(appt as any);
    expect(order.pax?.total).toBe(3);
  });
});
