import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Check } from 'lucide-react';
import { cn, formatCurrency } from '../lib/utils';
import VirtualKeypad from './VirtualKeypad';

interface TouchInputProps {
  label: string;
  value: number | string;
  onChange: (value: number | string) => void;
  type?: 'number' | 'text' | 'price';
  placeholder?: string;
  className?: string;
  allowDecimal?: boolean;
  disabled?: boolean;
}

export default function TouchInput({ 
  label, 
  value, 
  onChange, 
  type = 'number', 
  placeholder,
  className,
  allowDecimal = true,
  disabled = false
}: TouchInputProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [tempValue, setTempValue] = useState(value.toString());

  const handleKeyPress = (key: string) => {
    if (key === 'C') {
        setTempValue('0');
    } else if (key === '⌫') {
        setTempValue(prev => prev.length > 1 ? prev.slice(0, -1) : '0');
    } else if (key === '.') {
        if (allowDecimal && !tempValue.includes('.')) setTempValue(prev => prev + '.');
    } else {
        setTempValue(prev => prev === '0' ? key : prev + key);
    }
  };

  const handleConfirm = () => {
    const finalVal = type === 'text' ? tempValue : (parseFloat(tempValue) || 0);
    onChange(finalVal);
    setIsOpen(false);
  };

  const displayValue = type === 'price' ? formatCurrency(parseFloat(value.toString()) || 0) : value;

  return (
    <>
      <div className={cn("space-y-2", className)}>
        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block px-1">{label}</label>
        <button 
          onClick={() => { if (!disabled) { setTempValue(value.toString()); setIsOpen(true); } }}
          disabled={disabled}
          className={cn(
            "w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-left font-black text-slate-800 transition-all min-h-[56px] flex items-center",
            disabled ? "opacity-50 cursor-not-allowed bg-slate-100" : "hover:border-indigo-500/50"
          )}
        >
          {displayValue || <span className="text-slate-300 italic">{placeholder}</span>}
        </button>
      </div>

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              onClick={() => setIsOpen(false)} 
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" 
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-sm rounded-[40px] shadow-2xl overflow-hidden flex flex-col"
            >
               <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                  <div>
                    <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">{label}</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Input Sequence Initialization</p>
                  </div>
                  <button onClick={() => setIsOpen(false)} className="w-10 h-10 bg-white shadow-sm border border-slate-100 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-500 transition-colors">
                    <X size={20} />
                  </button>
               </div>

               <div className="p-8 space-y-8">
                  <div className="bg-slate-900 rounded-2xl p-6 border border-white/5 shadow-inner">
                     <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-1">Live Buffer</span>
                     <div className="text-4xl font-black text-white font-mono tracking-widest truncate">
                        {type === 'price' ? 'RM ' : ''}{tempValue}
                        <span className="w-2 h-8 bg-indigo-500 inline-block align-middle ml-1 animate-pulse" />
                     </div>
                  </div>

                  <VirtualKeypad 
                    onKeyPress={handleKeyPress}
                    keys={[1, 2, 3, 4, 5, 6, 7, 8, 9, allowDecimal ? '.' : 'C', 0, '⌫']}
                  />

                  <button 
                    onClick={handleConfirm}
                    className="w-full py-6 bg-indigo-600 text-white rounded-[24px] font-black uppercase tracking-[0.3em] shadow-xl shadow-indigo-200 hover:bg-indigo-500 active:scale-95 transition-all flex items-center justify-center gap-3"
                  >
                     <Check size={20} strokeWidth={3} /> CONFIRM_ENTRY
                  </button>
               </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
