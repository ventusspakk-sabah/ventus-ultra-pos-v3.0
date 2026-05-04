import { AlertTriangle, CircleDollarSign, Clock3, ShieldAlert } from 'lucide-react';
import { useMemo } from 'react';
import { usePos } from '../../context/PosContext';
import KpiCard from '../../components/v3/KpiCard';
import WorkspacePanel from '../../components/v3/WorkspacePanel';
import { buildShiftConsole } from '../../lib/v3/shiftConsole';

export default function ShiftConsole() {
  const { currentShift, orderHistory, shifts } = usePos() as any;
  const consoleData = useMemo(() => buildShiftConsole({ currentShift, orderHistory }), [currentShift, orderHistory]);

  return (
    <div className="space-y-6">
      <WorkspacePanel eyebrow="Shift Console" title="班次與現金控制台" subtitle="把開班、差異、阻擋關班原因與歷史班次放在同一個控制面板。">
        <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-4 gap-4">
          <KpiCard label="預期現金" value={`RM ${consoleData.expectedCash.toFixed(2)}`} icon={<CircleDollarSign size={18} />} tone="accent" />
          <KpiCard label="實際現金" value={`RM ${consoleData.actualCash.toFixed(2)}`} icon={<ShieldAlert size={18} />} tone={consoleData.cashDiff === 0 ? 'success' : 'warning'} />
          <KpiCard label="現金差異" value={`${consoleData.cashDiff > 0 ? '+' : ''}${consoleData.cashDiff.toFixed(2)}`} icon={<AlertTriangle size={18} />} tone={consoleData.cashDiff === 0 ? 'success' : 'danger'} />
          <KpiCard label="阻擋關班" value={String(consoleData.blockerCount)} hint={currentShift ? '目前班次進行中' : '目前沒有開班'} icon={<Clock3 size={18} />} tone={consoleData.blockerCount > 0 ? 'danger' : 'success'} />
        </div>
      </WorkspacePanel>

      <div className="grid grid-cols-1 xl:grid-cols-[1.1fr_0.95fr] gap-6">
        <WorkspacePanel eyebrow="Blockers" title="關班阻擋與待處理單" subtitle="專業 POS 班次控制必須先看阻擋原因，再做關班動作。">
          <div className="space-y-3">
            {consoleData.blockers.length === 0 ? (
              <div className="rounded-[1.6rem] border border-emerald-200 bg-emerald-50 p-5 text-emerald-700 font-bold">目前沒有待處理訂單，可以進行關班核對。</div>
            ) : (
              consoleData.blockers.map((order: any) => (
                <div key={order.id} className="rounded-[1.6rem] border border-rose-200 bg-rose-50 p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-black text-slate-900">{order.customerName || order.id}</div>
                    <div className="text-[10px] font-black uppercase tracking-[0.22em] text-rose-600 mt-1">{order.status}</div>
                  </div>
                  <div className="text-xs text-slate-500">ORDER {String(order.id).slice(-6)}</div>
                </div>
              ))
            )}
          </div>
        </WorkspacePanel>

        <WorkspacePanel eyebrow="Shift History" title="最近班次" subtitle="快速查看最近結班結果與對帳狀態。">
          <div className="space-y-3">
            {(shifts || []).slice(0, 5).map((shift: any) => (
              <div key={shift.id} className="rounded-[1.6rem] border border-slate-800 bg-[#0d1526] p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-black text-slate-100">{shift.operator || 'Shift'}</div>
                  <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-500 mt-1">{shift.endTime || shift.startTime}</div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-black text-cyan-200">RM {Number(shift.actualCash || shift.cashSales || 0).toFixed(2)}</div>
                  <div className={`text-[10px] font-black uppercase tracking-[0.22em] mt-1 ${Number(shift.diff || 0) === 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {Number(shift.diff || 0) === 0 ? '已對平' : `差異 ${Number(shift.diff || 0).toFixed(2)}`}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </WorkspacePanel>
      </div>
    </div>
  );
}
