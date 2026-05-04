import React, { useState } from 'react';
import { ShieldCheck, Delete } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useApp } from '../../context/AppContext';
import FlagshipModalFrame from '../v3/FlagshipModalFrame';

interface SecurityPinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  title?: string;
  description?: string;
}

export default function SecurityPinModal({ isOpen, onClose, onSuccess, title = "管理員授權", description = "請輸入主管 PIN 以繼續此敏感操作" }: SecurityPinModalProps) {
  const { state } = useApp();
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const handleKeyPress = (num: string) => {
    if (pin.length < 4) {
      const newPin = pin + num;
      setPin(newPin);
      if (newPin.length === 4) {
        if (newPin === state.settings.admin_pin) {
          onSuccess();
          setPin('');
        } else {
          setError(true);
          setTimeout(() => {
            setError(false);
            setPin('');
          }, 600);
        }
      }
    }
  };

  const handleBackspace = () => {
    setPin(prev => prev.slice(0, -1));
  };

  return (
    <FlagshipModalFrame
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={description}
      maxWidthClass="max-w-md"
    >
      <div
        className={cn(
          "flex flex-col items-center transition-all duration-300",
          error ? "translate-x-1" : ""
        )}
      >
            <div className="w-20 h-20 bg-cyan-400/10 border border-cyan-400/20 rounded-3xl flex items-center justify-center text-cyan-300 mb-8 shadow-inner">
               <ShieldCheck size={40} />
            </div>

            <div className="flex gap-4 mb-12">
               {[0, 1, 2, 3].map((i) => (
                 <div 
                  key={i}
                  className={cn(
                    "w-14 h-20 rounded-2xl border-2 flex items-center justify-center transition-all duration-300",
                    pin.length > i ? "bg-cyan-400/15 border-cyan-400/30 shadow-xl" : "bg-slate-900 border-slate-700",
                    error ? "border-rose-500 bg-rose-400/10" : ""
                  )}
                 >
                    {pin.length > i && <div className="w-3 h-3 bg-cyan-200 rounded-full" />}
                 </div>
               ))}
            </div>

            <div className="grid grid-cols-3 gap-4 w-full">
               {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                 <button
                  key={num}
                  onClick={() => handleKeyPress(num.toString())}
                  className="h-20 bg-slate-900 hover:bg-cyan-400/15 hover:text-cyan-200 rounded-[2rem] text-2xl font-black text-slate-100 border border-slate-700 transition-all active:scale-95 shadow-sm"
                 >
                   {num}
                 </button>
               ))}
               <button 
                onClick={onClose}
                className="h-20 bg-slate-900 hover:bg-rose-400/10 hover:text-rose-300 rounded-[2rem] text-xs font-black uppercase tracking-widest text-slate-400 border border-slate-700 transition-all shadow-sm"
               >
                 取消
               </button>
               <button
                onClick={() => handleKeyPress('0')}
                className="h-20 bg-slate-900 hover:bg-cyan-400/15 hover:text-cyan-200 rounded-[2rem] text-2xl font-black text-slate-100 border border-slate-700 transition-all active:scale-95 shadow-sm"
               >
                 0
               </button>
               <button
                onClick={handleBackspace}
                className="h-20 bg-slate-900 hover:bg-slate-800 hover:text-white rounded-[2rem] border border-slate-700 flex items-center justify-center transition-all active:scale-95 shadow-sm"
               >
                 <Delete size={24} />
               </button>
            </div>
      </div>
    </FlagshipModalFrame>
  );
}
