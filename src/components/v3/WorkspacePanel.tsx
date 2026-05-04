import { ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { v3ShellTokens } from '../../theme/v3/tokens';

interface WorkspacePanelProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

export default function WorkspacePanel({
  eyebrow,
  title,
  subtitle,
  actions,
  children,
  className
}: WorkspacePanelProps) {
  return (
    <section className={cn('rounded-[2rem] p-5 flex flex-col gap-5', v3ShellTokens.panel, className)}>
      <div className="flex items-start justify-between gap-4">
        <div>
          {eyebrow ? <div className="text-[10px] font-black uppercase tracking-[0.26em] text-cyan-300/75">{eyebrow}</div> : null}
          <div className="text-2xl font-black tracking-tight mt-2">{title}</div>
          {subtitle ? <div className="text-sm text-slate-400 mt-2">{subtitle}</div> : null}
        </div>
        {actions ? <div className="shrink-0 flex items-center gap-2">{actions}</div> : null}
      </div>
      {children}
    </section>
  );
}
