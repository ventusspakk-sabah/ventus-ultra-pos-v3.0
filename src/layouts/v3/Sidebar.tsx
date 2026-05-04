import React from 'react';
import { LayoutGrid, BedDouble, Receipt, WalletCards, Users, Boxes, BarChart3, UserCog, ShieldCheck, Settings } from 'lucide-react';
import { cn } from '../../lib/utils';
import { V3ModuleItem } from '../../lib/v3/moduleRegistry';
import { v3ShellTokens } from '../../theme/v3/tokens';

const iconMap: Record<string, React.ReactNode> = {
  POS: <LayoutGrid size={18} />,
  ROOM: <BedDouble size={18} />,
  RESIT: <Receipt size={18} />,
  CASH: <WalletCards size={18} />,
  CUSTOMER: <Users size={18} />,
  INVENTORY: <Boxes size={18} />,
  REPORTS: <BarChart3 size={18} />,
  STAFF: <UserCog size={18} />,
  APPROVAL: <ShieldCheck size={18} />,
  SETTINGS: <Settings size={18} />
};

interface SidebarProps {
  modules: V3ModuleItem[];
  activeView: string;
  onSelect: (view: string) => void;
  storeName?: string;
  role?: string;
}

export default function Sidebar({ modules, activeView, onSelect, storeName, role }: SidebarProps) {
  return (
    <aside className={cn('hidden xl:flex w-72 shrink-0 flex-col px-5 py-5', v3ShellTokens.sidebar)}>
      <div className="px-3 pb-5 border-b border-slate-800/80">
        <div className="text-[10px] font-black tracking-[0.28em] uppercase text-cyan-300/80">VENTUS ULTRA</div>
        <div className="text-2xl font-black tracking-tight mt-2">POS v3.0</div>
        <div className="text-sm text-slate-400 mt-2">{storeName || '未選擇分店'}</div>
        <div className="inline-flex mt-3 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-cyan-200">
          {role || 'GUEST'}
        </div>
      </div>

      <div className="pt-5 space-y-2">
        {modules.map((module) => {
          const isActive = activeView === module.id || (module.id === 'REPORTS' && activeView === 'DASHBOARD');
          return (
            <button
              key={module.id}
              onClick={() => onSelect(module.id)}
              className={cn(
                'w-full rounded-2xl px-4 py-3 flex items-center gap-3 text-left transition-all',
                isActive ? v3ShellTokens.activeNav : v3ShellTokens.inactiveNav
              )}
            >
              <span className="shrink-0">{iconMap[module.id]}</span>
              <span className="flex-1">
                <span className="block text-sm font-black tracking-wide">{module.label}</span>
                <span className="block text-[10px] uppercase tracking-[0.22em] opacity-60 mt-1">{module.id}</span>
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
