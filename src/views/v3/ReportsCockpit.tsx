import { AlertTriangle, Building2, ChartColumnBig, ClipboardList, Activity } from 'lucide-react';
import { useMemo } from 'react';
import { usePos } from '../../context/PosContext';
import KpiCard from '../../components/v3/KpiCard';
import WorkspacePanel from '../../components/v3/WorkspacePanel';
import { buildStoreKpiHome } from '../../lib/storeKpiHome';
import { buildOwnerBusinessHome } from '../../lib/ownerBusinessHome';
import { buildReportsCockpit } from '../../lib/v3/reportsCockpit';

export default function ReportsCockpit() {
  const { appointments, orderHistory, rooms, staff, inventory, stores, currentStore } = usePos() as any;
  const storeHome = useMemo(
    () => buildStoreKpiHome(appointments, orderHistory, rooms, staff, inventory, currentStore),
    [appointments, orderHistory, rooms, staff, inventory, currentStore]
  );
  const ownerHome = useMemo(
    () => buildOwnerBusinessHome(stores || [], appointments, orderHistory, rooms, staff, inventory),
    [stores, appointments, orderHistory, rooms, staff, inventory]
  );
  const cockpit = useMemo(() => buildReportsCockpit({ storeHome, ownerHome }), [storeHome, ownerHome]);

  return (
    <div className="space-y-6">
      <WorkspacePanel eyebrow="Reports Cockpit" title="營運駕駛艙" subtitle="先看健康度、風險與收入，再往下鑽取明細，符合專業 POS backoffice 視角。">
        <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-4 gap-4">
          <KpiCard label="今日營收" value={cockpit.heroRevenue} hint="本店完成收款累計" icon={<ChartColumnBig size={18} />} tone="accent" />
          <KpiCard label="今日預約" value={String(cockpit.todayAppointments)} hint={`已完成 ${cockpit.completedOrders} 單`} icon={<ClipboardList size={18} />} />
          <KpiCard label="服務中" value={String(cockpit.inProgressServices)} hint={`房況：可用 ${cockpit.roomStatus.vacant}`} icon={<Activity size={18} />} tone="warning" />
          <KpiCard label="注意事項" value={String(cockpit.attentionCount)} hint={`健康度：${cockpit.health}`} icon={<AlertTriangle size={18} />} tone={cockpit.attentionCount > 0 ? 'danger' : 'success'} />
        </div>
      </WorkspacePanel>

      <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_0.95fr] gap-6">
        <WorkspacePanel eyebrow="Store Health" title="門店健康與營運阻塞" subtitle="把目前最需要處理的風險集中顯示。">
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-[1.5rem] bg-[#0d1526] border border-slate-800 p-4">
              <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-500">預約衝突</div>
              <div className="text-3xl font-black mt-3 text-rose-300">{cockpit.alerts.conflictedAppointments || 0}</div>
            </div>
            <div className="rounded-[1.5rem] bg-[#0d1526] border border-slate-800 p-4">
              <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-500">未分配預約</div>
              <div className="text-3xl font-black mt-3 text-amber-300">{cockpit.alerts.unassignedAppointments || 0}</div>
            </div>
            <div className="rounded-[1.5rem] bg-[#0d1526] border border-slate-800 p-4">
              <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-500">低庫存</div>
              <div className="text-3xl font-black mt-3 text-cyan-300">{cockpit.alerts.lowStockItems || 0}</div>
            </div>
            <div className="rounded-[1.5rem] bg-[#0d1526] border border-slate-800 p-4">
              <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-500">最強門店</div>
              <div className="text-xl font-black mt-3 text-slate-100">{cockpit.topStore?.storeName || 'N/A'}</div>
              <div className="text-sm text-slate-400 mt-2">RM {Number(cockpit.topStore?.revenue || 0).toFixed(2)}</div>
            </div>
          </div>
        </WorkspacePanel>

        <WorkspacePanel eyebrow="Cross-store Snapshot" title="跨店快照" subtitle="把全局與本店視角合併在第一屏。">
          <div className="space-y-3">
            {(ownerHome.storeRankings || []).slice(0, 4).map((store: any) => (
              <div key={store.storeId} className="rounded-[1.5rem] bg-[#0d1526] border border-slate-800 p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-cyan-400/10 text-cyan-200 flex items-center justify-center">
                    <Building2 size={18} />
                  </div>
                  <div>
                    <div className="text-sm font-black text-slate-100">{store.storeName}</div>
                    <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-500 mt-1">{store.completedOrders} 單完成</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-black text-cyan-200">RM {Number(store.revenue || 0).toFixed(2)}</div>
                </div>
              </div>
            ))}
          </div>
        </WorkspacePanel>
      </div>
    </div>
  );
}
