import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Modifier, Service } from '../../types';
import { X, Check, Timer, DollarSign, Plus } from 'lucide-react';
import { formatCurrency } from '../../lib/utils';
import { cn } from '../../lib/utils';

interface ModifierModalProps {
  isOpen: boolean;
  service: Service;
  onClose: () => void;
  onConfirm: (selected: Modifier[]) => void;
}

export default function ModifierModal({ isOpen, service, onClose, onConfirm }: ModifierModalProps) {
  const [selectedModifiers, setSelectedModifiers] = useState<Modifier[]>([]);

  const toggleModifier = (modifier: Modifier) => {
    setSelectedModifiers(prev => 
      prev.find(m => m.id === modifier.id) 
        ? prev.filter(m => m.id !== modifier.id)
        : [...prev, modifier]
    );
  };

  const totalPriceAdjustment = selectedModifiers.reduce((acc, m) => acc + m.price_adjustment, 0);
  const totalDurationAdjustment = selectedModifiers.reduce((acc, m) => acc + m.duration_adjustment, 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 sm:p-12">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="relative w-full max-w-2xl bg-white rounded-[40px] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
          >
            <header className="p-8 border-b border-slate-100 flex justify-between items-center shrink-0">
              <div>
                <h2 className="text-2xl font-black text-slate-800 tracking-tight uppercase">Enhance Service</h2>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                  Add modifiers for {service.name}
                </p>
              </div>
              <button 
                onClick={onClose}
                className="p-3 hover:bg-slate-100 rounded-full text-slate-400 transition-all"
              >
                <X size={24} />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto p-8 space-y-6 no-scrollbar">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {service.modifiers?.map((modifier) => {
                  const isSelected = selectedModifiers.find(m => m.id === modifier.id);
                  return (
                    <motion.button
                      key={modifier.id}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => toggleModifier(modifier)}
                      className={cn(
                        "p-6 rounded-3xl border-2 transition-all flex flex-col text-left group",
                        isSelected 
                          ? "bg-indigo-50 border-indigo-600 shadow-lg shadow-indigo-100" 
                          : "bg-white border-slate-100 hover:border-slate-300"
                      )}
                    >
                      <div className="flex justify-between items-start mb-4">
                        <span className={cn(
                          "w-12 h-12 rounded-2xl flex items-center justify-center text-xl transition-all",
                          isSelected ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500 group-hover:bg-slate-200"
                        )}>
                          {isSelected ? <Check size={24} /> : <Plus size={24} />}
                        </span>
                        <div className="text-right">
                          <p className={cn(
                            "text-lg font-black tracking-tight",
                            modifier.price_adjustment > 0 ? "text-rose-500" : "text-emerald-500"
                          )}>
                            {modifier.price_adjustment > 0 ? '+' : ''}{formatCurrency(modifier.price_adjustment)}
                          </p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center justify-end gap-1">
                            <Timer size={10} /> {modifier.duration_adjustment > 0 ? '+' : ''}{modifier.duration_adjustment}m
                          </p>
                        </div>
                      </div>
                      <h3 className="font-black text-slate-800 uppercase leading-tight mb-1">{modifier.name}</h3>
                      {modifier.description && (
                         <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{modifier.description}</p>
                      )}
                      {modifier.required_skills && modifier.required_skills.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-1">
                          {modifier.required_skills.map(skill => (
                            <span key={skill} className="px-2 py-0.5 bg-slate-100 rounded text-[8px] font-black uppercase text-slate-500 tracking-tighter">
                              Skill: {skill}
                            </span>
                          ))}
                        </div>
                      )}
                    </motion.button>
                  );
                })}
              </div>

              {(!service.modifiers || service.modifiers.length === 0) && (
                <div className="py-20 text-center opacity-30">
                  <p className="font-black text-xl tracking-widest uppercase">No modifiers available</p>
                </div>
              )}
            </div>

            <footer className="p-8 bg-slate-50 border-t border-slate-100">
               <div className="bg-white p-6 rounded-3xl border border-slate-200 mb-6 flex justify-between items-center shadow-inner">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Base Duration: {service.duration_minutes}m</p>
                    <h4 className="text-xl font-black text-slate-800 uppercase tracking-tight">
                      Adjusted: <span className="text-indigo-600">{service.duration_minutes + totalDurationAdjustment}m</span>
                    </h4>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Base Price: {formatCurrency(service.price)}</p>
                    <h4 className="text-3xl font-black text-indigo-600 tracking-tighter">
                      {formatCurrency(service.price + totalPriceAdjustment)}
                    </h4>
                  </div>
               </div>

               <button 
                onClick={() => onConfirm(selectedModifiers)}
                className="w-full py-5 bg-indigo-600 text-white rounded-3xl font-black text-sm uppercase tracking-widest shadow-xl shadow-indigo-100 hover:bg-indigo-700 active:scale-[0.98] transition-all flex items-center justify-center gap-3"
               >
                 Confirm Selections
               </button>
            </footer>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
