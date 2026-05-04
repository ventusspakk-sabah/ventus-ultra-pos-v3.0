
import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '../lib/utils';

export const RingBtn = ({ icon, label, x, y, isDark, onClick }: any) => (
  <motion.button
    initial={{ scale: 0, x: 0, y: 0 }}
    animate={{ scale: 1, x, y }}
    exit={{ scale: 0, x: 0, y: 0 }}
    onClick={onClick}
    className={cn(
      "absolute w-14 h-14 rounded-full flex flex-col items-center justify-center shadow-xl border transition-colors",
      isDark ? "bg-zinc-800 border-zinc-700 text-white" : "bg-white border-slate-100 text-slate-600"
    )}
  >
    <div className="scale-90">{icon}</div>
    <span className="text-[7px] font-black uppercase mt-0.5">{label}</span>
  </motion.button>
);

export const TabItem = ({ icon, label, active, onClick, isDark }: any) => (
  <button 
    onClick={onClick}
    className={cn(
      "flex flex-col items-center gap-1 transition-all",
      active 
        ? (isDark ? "text-emerald-400" : "text-violet-600") 
        : (isDark ? "text-zinc-600" : "text-slate-400")
    )}
  >
    <div className={cn("p-2 rounded-xl", active && (isDark ? "bg-zinc-900" : "bg-violet-50"))}>
      {React.cloneElement(icon as React.ReactElement, { size: 20 })}
    </div>
    <span className="text-[9px] font-bold uppercase tracking-widest">{label}</span>
  </button>
);

export const VirtualKeypad = ({ value, onChange, onConfirm, onCancel, title }: any) => {
  const handleKey = (key: string) => {
    if (key === 'C') onChange('');
    else if (key === '⌫') onChange(value.toString().slice(0, -1));
    else if (key === '.') {
      if (!value.toString().includes('.')) onChange(value + '.');
    } else {
      onChange(value + key);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-[3rem] p-8 w-full max-w-sm shadow-[0_32px_64px_-12px_rgba(0,0,0,0.2)]">
        <div className="mb-6 text-center">
          <div className="text-[10px] font-black opacity-30 uppercase tracking-widest mb-2 text-slate-500">{title || '輸入金額'}</div>
          <div className="text-4xl font-black font-mono tracking-tighter bg-slate-50 p-6 rounded-[2rem] border border-slate-100 min-h-[5rem] flex items-center justify-center text-slate-800">
            {value || '0.00'}
          </div>
        </div>
        
        <div className="grid grid-cols-3 gap-3 mb-8">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'].map(k => (
            <button key={k} onClick={() => handleKey(k)} className="h-16 rounded-2xl bg-slate-50 text-xl font-black hover:bg-slate-100 active:scale-95 transition-all text-slate-700">
              {k}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <button onClick={onCancel} className="py-5 bg-slate-100 rounded-3xl font-black text-xs uppercase tracking-widest text-slate-500 hover:bg-slate-200 transition-all">取消</button>
          <button onClick={onConfirm} className="py-5 bg-violet-600 text-white rounded-3xl font-black text-xs uppercase tracking-widest shadow-xl shadow-violet-200 hover:bg-violet-700 transition-all">確定完成</button>
        </div>
      </motion.div>
    </div>
  );
};
