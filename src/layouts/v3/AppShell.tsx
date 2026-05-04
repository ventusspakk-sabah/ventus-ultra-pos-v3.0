import { ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { v3ShellTokens } from '../../theme/v3/tokens';

interface AppShellProps {
  sidebar: ReactNode;
  topbar: ReactNode;
  rail: ReactNode;
  children: ReactNode;
}

export default function AppShell({ sidebar, topbar, rail, children }: AppShellProps) {
  return (
    <div className={cn('h-[100dvh] w-full flex overflow-hidden', v3ShellTokens.app)}>
      {sidebar}
      <div className="min-w-0 flex-1 flex flex-col">
        {topbar}
        <div className="min-h-0 flex-1 flex overflow-hidden">
          <div className="min-w-0 flex-1 overflow-y-auto">
            <div className="p-5 md:p-6 xl:p-7">{children}</div>
          </div>
          {rail}
        </div>
      </div>
    </div>
  );
}
