import { Bell, Clock3, Store, UserCircle2 } from 'lucide-react';
import { cn } from '../../lib/utils';
import { v3ShellTokens } from '../../theme/v3/tokens';

interface TopbarProps {
  currentTime: string;
  storeName?: string;
  role?: string;
  userName?: string;
  isShiftOpen: boolean;
  notificationsCount: number;
}

export default function Topbar({
  currentTime,
  storeName,
  role,
  userName,
  isShiftOpen,
  notificationsCount
}: TopbarProps) {
  return (
    <div className={cn('sticky top-0 z-20 h-20 px-6 flex items-center justify-between', v3ShellTokens.topbar)}>
      <div className="flex items-center gap-4">
        <div className={cn('rounded-2xl px-4 py-3 flex items-center gap-3', v3ShellTokens.panelMuted)}>
          <Store size={18} className="text-cyan-300" />
          <div>
            <div className="text-[10px] font-black uppercase tracking-[0.24em] text-slate-500">Store</div>
            <div className="text-sm font-bold text-slate-100">{storeName || '未選擇分店'}</div>
          </div>
        </div>
        <div className={cn('rounded-2xl px-4 py-3 flex items-center gap-3', v3ShellTokens.panelMuted)}>
          <Clock3 size={18} className={isShiftOpen ? 'text-emerald-300' : 'text-rose-300'} />
          <div>
            <div className="text-[10px] font-black uppercase tracking-[0.24em] text-slate-500">Shift</div>
            <div className="text-sm font-bold text-slate-100">{isShiftOpen ? 'OPEN' : 'CLOSED'}</div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className={cn('rounded-2xl px-4 py-3 flex items-center gap-3', v3ShellTokens.panelMuted)}>
          <Bell size={16} className="text-amber-300" />
          <div>
            <div className="text-[10px] font-black uppercase tracking-[0.24em] text-slate-500">Alerts</div>
            <div className="text-sm font-bold text-slate-100">{notificationsCount}</div>
          </div>
        </div>
        <div className={cn('rounded-2xl px-4 py-3 flex items-center gap-3', v3ShellTokens.panelMuted)}>
          <UserCircle2 size={18} className="text-cyan-300" />
          <div>
            <div className="text-[10px] font-black uppercase tracking-[0.24em] text-slate-500">{role || 'ROLE'}</div>
            <div className="text-sm font-bold text-slate-100">{userName || '未登入'}</div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] font-black uppercase tracking-[0.24em] text-slate-500">Now</div>
          <div className="text-sm font-mono font-bold text-slate-100">{currentTime}</div>
        </div>
      </div>
    </div>
  );
}
