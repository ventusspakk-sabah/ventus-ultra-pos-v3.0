import { Activity, ArrowRight, BedDouble, BriefcaseBusiness, CreditCard, Sparkles, Users } from 'lucide-react';
import { useMemo } from 'react';
import KpiCard from '../../components/v3/KpiCard';
import WorkspacePanel from '../../components/v3/WorkspacePanel';
import { buildRoomMonitoringBoard } from '../../lib/roomMonitoring';
import { buildStoreKpiHome } from '../../lib/storeKpiHome';
import { usePos } from '../../context/PosContext';

interface OperationsHomeProps {
  onOpenModule: (view: string) => void;
}

const quickModules = [
  { id: 'POS', title: '收銀工作站', subtitle: '開單、掛單、結帳、派房', icon: <CreditCard size={18} /> },
  { id: 'ROOM', title: '房務調度牆', subtitle: '候位、派房、技師、房況', icon: <BedDouble size={18} /> },
  { id: 'REPORTS', title: '營運駕駛艙', subtitle: '營收、風險、匯出、概覽', icon: <BriefcaseBusiness size={18} /> },
  { id: 'CUSTOMER', title: '會員 CRM', subtitle: '快速選客、錢包、消費紀錄', icon: <Users size={18} /> }
];

export default function OperationsHome({ onOpenModule }: OperationsHomeProps) {
  const { appointments, orderHistory, rooms, staff, inventory, currentStore, notifications, currentUser, isShiftOpen } = usePos() as any;

  const kpi = useMemo(
    () => buildStoreKpiHome(appointments, orderHistory, rooms, staff, inventory, currentStore),
    [appointments, orderHistory, rooms, staff, inventory, currentStore]
  );
  const roomBoard = useMemo(
    () => buildRoomMonitoringBoard(rooms, orderHistory, currentStore),
    [rooms, orderHistory, currentStore]
  );

  return (
    <div className="space-y-6">
      <WorkspacePanel
        eyebrow="Operations Home"
        title="企業旗艦工作站"
        subtitle={`歡迎回來，${currentUser?.name || '同事'}。這裡集中顯示今天最重要的營運、收銀與房務節奏。`}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <KpiCard label="今日營收" value={`RM ${Number(kpi.summary.todayRevenue || 0).toFixed(2)}`} hint="已完成收款累計" icon={<Sparkles size={18} />} tone="accent" />
          <KpiCard label="服務中" value={String(kpi.summary.inProgressServices || 0)} hint="目前正在履約中的訂單" icon={<Activity size={18} />} tone="warning" />
          <KpiCard label="可用房" value={String(roomBoard.overview.vacant || 0)} hint={`候位 ${roomBoard.overview.pending || 0} 單`} icon={<BedDouble size={18} />} tone="success" />
          <KpiCard label="注意事項" value={String(kpi.alerts.totalAttentionItems || notifications.length || 0)} hint={isShiftOpen ? '班次已開啟' : '目前未開班'} icon={<Users size={18} />} tone={isShiftOpen ? 'default' : 'danger'} />
        </div>
      </WorkspacePanel>

      <div className="grid grid-cols-1 xl:grid-cols-[1.45fr_0.95fr] gap-6">
        <WorkspacePanel
          eyebrow="Priority Modules"
          title="今天最常用的模組"
          subtitle="依專業 POS 工作站標準，把高頻動作集中在第一屏。"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {quickModules.map((module) => (
              <button
                key={module.id}
                onClick={() => onOpenModule(module.id)}
                className="rounded-[1.75rem] border border-slate-800 bg-[#0d1526] p-5 text-left hover:border-cyan-400/35 transition-all group"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-cyan-400/10 text-cyan-200 flex items-center justify-center">
                    {module.icon}
                  </div>
                  <ArrowRight size={18} className="text-slate-600 group-hover:text-cyan-200 transition-colors" />
                </div>
                <div className="text-lg font-black mt-5">{module.title}</div>
                <div className="text-sm text-slate-400 mt-2">{module.subtitle}</div>
              </button>
            ))}
          </div>
        </WorkspacePanel>

        <WorkspacePanel
          eyebrow="Live Snapshot"
          title="即時營運快照"
          subtitle="不用切頁，也能先知道今天卡在哪裡。"
        >
          <div className="space-y-3">
            <div className="rounded-[1.5rem] bg-[#0d1526] border border-slate-800 p-4">
              <div className="text-[10px] font-black uppercase tracking-[0.24em] text-slate-500">房務狀態</div>
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div>
                  <div className="text-sm text-slate-400">使用中</div>
                  <div className="text-2xl font-black text-amber-300">{roomBoard.overview.occupied || 0}</div>
                </div>
                <div>
                  <div className="text-sm text-slate-400">清潔中</div>
                  <div className="text-2xl font-black text-cyan-300">{roomBoard.overview.cleaning || 0}</div>
                </div>
              </div>
            </div>
            <div className="rounded-[1.5rem] bg-[#0d1526] border border-slate-800 p-4">
              <div className="text-[10px] font-black uppercase tracking-[0.24em] text-slate-500">人員狀態</div>
              <div className="grid grid-cols-3 gap-3 mt-4">
                <div>
                  <div className="text-sm text-slate-400">上班</div>
                  <div className="text-xl font-black text-emerald-300">{kpi.staffStatus.onDuty || 0}</div>
                </div>
                <div>
                  <div className="text-sm text-slate-400">休息</div>
                  <div className="text-xl font-black text-amber-300">{kpi.staffStatus.break || 0}</div>
                </div>
                <div>
                  <div className="text-sm text-slate-400">下班</div>
                  <div className="text-xl font-black text-slate-200">{kpi.staffStatus.offDuty || 0}</div>
                </div>
              </div>
            </div>
          </div>
        </WorkspacePanel>
      </div>
    </div>
  );
}
