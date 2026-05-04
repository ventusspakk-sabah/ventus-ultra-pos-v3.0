import { cn } from '../../lib/utils';
import { SummaryRailPayload } from '../../lib/v3/summaryRail';
import { v3ShellTokens } from '../../theme/v3/tokens';

interface SummaryRailProps {
  rail: SummaryRailPayload;
}

export default function SummaryRail({ rail }: SummaryRailProps) {
  return (
    <aside className={cn('hidden 2xl:flex w-80 shrink-0 flex-col px-5 py-5 gap-4', v3ShellTokens.rail)}>
      <div className={cn('rounded-[1.75rem] p-5', v3ShellTokens.panel)}>
        <div className="text-[10px] font-black uppercase tracking-[0.24em] text-cyan-300/75">Context Rail</div>
        <div className="text-2xl font-black tracking-tight mt-3">{rail.title}</div>
        {rail.subtitle ? <div className="text-sm text-slate-400 mt-2">{rail.subtitle}</div> : null}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {rail.metrics.map((metric) => (
          <div key={metric.label} className={cn('rounded-[1.5rem] p-4', v3ShellTokens.panelMuted)}>
            <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-500">{metric.label}</div>
            <div className="text-xl font-black tracking-tight mt-2 text-slate-100">{metric.value}</div>
          </div>
        ))}
      </div>
    </aside>
  );
}
