import { useState, useEffect } from 'react';

export function useApi() {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [data, setData] = useState<any>(null);

  const checkHealth = async () => {
    setStatus('loading');
    try {
      const res = await fetch('/api/health');
      const json = await res.json();
      setData(json);
      setStatus('success');
      return json;
    } catch (e) {
      console.error('API Error:', e);
      setStatus('error');
    }
  };

  const getOrders = async () => {
    try {
      const res = await fetch('/api/orders');
      const json = await res.json();
      return json.data;
    } catch (e) {
      console.error(e);
      return [];
    }
  };

  const syncOrder = async (order: any) => {
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order)
      });
      return await res.json();
    } catch (e) {
      console.error('API Sync Error:', e);
      throw e;
    }
  };

  return { status, data, checkHealth, getOrders, syncOrder };
}
