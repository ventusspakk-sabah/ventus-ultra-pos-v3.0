import React from 'react';
import { cn } from '../lib/utils';

interface VirtualKeypadProps {
  onKeyPress: (key: string) => void;
  onClear?: () => void;
  onBackspace?: () => void;
  className?: string;
  keys?: (string | number)[];
}

export default function VirtualKeypad({ 
  onKeyPress, 
  onClear, 
  onBackspace,
  className,
  keys = [1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, '⌫']
}: VirtualKeypadProps) {
  const handleClick = (k: string | number) => {
    if (k === 'C' && onClear) onClear();
    else if (k === '⌫' && onBackspace) onBackspace();
    else onKeyPress(k.toString());
  };

  return (
    <div className={cn("grid grid-cols-3 gap-3 w-full", className)}>
      {keys.map((btn) => (
        <button
          key={btn.toString()}
          onClick={() => handleClick(btn)}
          className={cn(
            "h-20 rounded-[2rem] text-3xl font-black transition-all active:scale-95 flex items-center justify-center border-b-4",
            btn === 'C' 
              ? "bg-rose-50 text-rose-500 border-rose-200 hover:bg-rose-100 shadow-sm" 
              : btn === '⌫'
                ? "bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100 shadow-sm"
                : "bg-white text-slate-800 border-slate-100 hover:bg-slate-50 hover:border-slate-300 shadow-lg shadow-black/[0.02]"
          )}
        >
          {btn}
        </button>
      ))}
    </div>
  );
}
