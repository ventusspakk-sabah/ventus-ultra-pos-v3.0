import { ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { v3ShellTokens } from '../../theme/v3/tokens';

interface KpiCardProps {
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
  tone?: 'default' | 'accent' | 'success' | 'warning' | 'danger';
}

const toneMap = {
  default: 'text-slate-100',
  accent: 'text-cyan-200',
  success: 'text-emerald-300',
  warning: 'text-amber-300',
  danger: 'text-rose-300'
} as const;

export default function KpiCard({ label, value, hint, icon, tone = 'default' }: KpiCardProps) {
  return (
    <div className={cn('rounded-[1.75rem] p-5 min-h-[132px] flex flex-col justify-between', v3ShellTokens.panel)}>
      <div className="flex items-start justify-between gap-4">
        <div className="text-[10px] font-black uppercase tracking-[0.26em] text-slate-500">{label}</div>
        {icon ? <div className="text-cyan-300/80">{icon}</div> : null}
      </div>
      <div>
        <div className={cn('text-3xl font-black tracking-tight', toneMap[tone])}>{value}</div>
        {hint ? <div className="text-sm text-slate-400 mt-2">{hint}</div> : null}
      </div>
    </div>
  );
}
