import { ReactNode } from 'react';

interface ActionStripProps {
  children: ReactNode;
}

export default function ActionStrip({ children }: ActionStripProps) {
  return <div className="flex flex-wrap items-center gap-3">{children}</div>;
}
