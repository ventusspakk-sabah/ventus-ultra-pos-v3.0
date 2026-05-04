export interface SummaryMetric {
  label: string;
  value: string;
}

export interface SummaryRailPayload {
  title: string;
  subtitle?: string;
  metrics: SummaryMetric[];
}

export function buildSummaryRail(view: string, snapshot: any): SummaryRailPayload {
  if (view === 'POS') {
    const itemCount = (snapshot.cart || []).reduce((sum: number, row: any) => sum + Number(row.qty || 0), 0);
    const guestCount = Number(snapshot.paxM || 0) + Number(snapshot.paxF || 0);
    return {
      title: '當前交易',
      subtitle: snapshot.currentStore?.name || '未選擇分店',
      metrics: [
        { label: '商品數', value: String(itemCount) },
        { label: '顧客', value: snapshot.selectedCustomer?.name || 'Walk-in' },
        { label: '人頭', value: String(guestCount) },
        { label: '應付', value: `RM ${Number(snapshot.totalWithTax || 0).toFixed(2)}` }
      ]
    };
  }

  if (view === 'ROOM') {
    const overview = snapshot.roomBoard?.overview || {};
    return {
      title: '調度摘要',
      metrics: [
        { label: '可用房', value: String(Number(overview.vacant || 0)) },
        { label: '使用中', value: String(Number(overview.occupied || 0)) },
        { label: '清潔中', value: String(Number(overview.cleaning || 0)) },
        { label: '候位單', value: String(Number(overview.pending || 0)) }
      ]
    };
  }

  return {
    title: '模組摘要',
    subtitle: snapshot.currentUser?.name,
    metrics: []
  };
}
