
import React, { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { CartItem, Service } from '../types';
import { Trash2, Plus, Minus, CreditCard, Users, User, ChevronRight, Calculator, AlertCircle } from 'lucide-react';
import { cn, formatCurrency } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface CartProps {
  items: CartItem[];
  setItems: React.Dispatch<React.SetStateAction<CartItem[]>>;
  onCheckout: () => void;
}

export default function Cart({ items, setItems, onCheckout }: CartProps) {
  const { state } = useApp();

  const totals = useMemo(() => {
    const subtotal = items.reduce((acc, item) => acc + item.subtotal, 0);
    const tax = subtotal * state.settings.sstRate;
    const final = subtotal + tax;
    const headcount = items.reduce((acc, item) => acc + (item.female_count + item.male_count), 0);
    const serviceHeads = items.reduce((acc, item) => item.count_as_head ? acc + item.quantity : acc, 0);
    const isValidHeads = headcount === serviceHeads;
    return { subtotal, tax, final, headcount, serviceHeads, isValidHeads };
  }, [items, state.settings.sstRate]);

  const updateQuantity = (id: string, delta: number) => {
    setItems(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, item.quantity + delta);
        // Also update headcount proportional to base headcount if desired, 
        // but for now we keep it simple: quantity update.
        return {
          ...item,
          quantity: newQty,
          subtotal: item.price * newQty
        };
      }
      return item;
    }));
  };

  const removeItem = (id: string) => {
    setItems(prev => prev.filter(item => item.id !== id));
  };

  return (
    <div className="h-full flex flex-col bg-white border-l border-slate-200">
      <div className="p-6 border-b border-slate-100 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black tracking-tight text-slate-800">TICKET</h2>
          <p className="text-xs font-bold text-slate-400">Order #{new Date().getTime().toString().slice(-6)}</p>
        </div>
        <div className="bg-indigo-50 px-3 py-1 rounded-xl flex items-center gap-2">
          <Users size={14} className="text-indigo-600" />
          <span className="text-sm font-black text-indigo-600">{totals.headcount} Guests</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4 no-scrollbar">
        <AnimatePresence mode="popLayout">
          {items.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="h-full flex flex-col items-center justify-center text-slate-300"
            >
              <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                <Calculator size={48} />
              </div>
              <p className="font-bold text-sm">Ticket is empty</p>
              <p className="text-[10px] uppercase font-black tracking-widest mt-1">Select services to begin</p>
            </motion.div>
          ) : (
            items.map(item => (
              <motion.div
                key={item.id}
                layout
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -20, opacity: 0 }}
                className="group relative bg-slate-50 border border-slate-100 p-4 rounded-2xl transition-all"
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1 min-w-0 pr-4">
                    <h4 className="font-bold text-slate-800 text-sm truncate">{item.service_name}</h4>
                    <div className="flex items-center gap-2 mt-1">
                      {item.female_count > 0 && <span className="text-[10px] font-bold text-pink-500 bg-pink-50 px-1.5 py-0.5 rounded">👩 {item.female_count}</span>}
                      {item.male_count > 0 && <span className="text-[10px] font-bold text-blue-500 bg-blue-50 px-1.5 py-0.5 rounded">👨 {item.male_count}</span>}
                    </div>
                    {item.selected_modifiers && item.selected_modifiers.length > 0 && (
                      <div className="mt-2 space-y-1">
                        {item.selected_modifiers.map(m => (
                          <div key={m.id} className="flex justify-between items-center text-[9px] font-bold uppercase tracking-widest text-slate-500 bg-white/50 px-2 py-0.5 rounded border border-slate-100">
                            <span>+ {m.name}</span>
                            <span>{formatCurrency(m.price_adjustment)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <button 
                    onClick={() => removeItem(item.id)}
                    className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-white rounded-lg transition-all opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center bg-white rounded-lg p-1 border border-slate-200">
                    <button onClick={() => updateQuantity(item.id, -1)} className="p-1 text-slate-400 hover:bg-slate-50 rounded"><Minus size={14} /></button>
                    <span className="w-8 text-center text-xs font-black">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.id, 1)} className="p-1 text-slate-400 hover:bg-slate-50 rounded"><Plus size={14} /></button>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-400 line-through mb-0.5">{formatCurrency(item.price)}</p>
                    <p className="font-black text-slate-800">{formatCurrency(item.subtotal)}</p>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      <div className="p-6 bg-slate-50 border-t border-slate-200 space-y-4">
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">Subtotal</span>
            <span className="font-bold text-slate-600">{formatCurrency(totals.subtotal)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">SST @ 6%</span>
            <span className="font-bold text-slate-600">{formatCurrency(totals.tax)}</span>
          </div>
          <div className="pt-3 border-t border-slate-200 flex justify-between items-baseline">
            <span className="font-black text-slate-800 text-lg uppercase tracking-tight">TOTAL</span>
            <span className="text-3xl font-black text-indigo-600 tracking-tighter">{formatCurrency(totals.final)}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <button className="flex items-center justify-center gap-2 py-3 bg-white border border-slate-200 rounded-xl text-xs font-black text-slate-600 hover:bg-slate-100 transition-all">
            HOLD TICKET
          </button>
          <button className="flex items-center justify-center gap-2 py-3 bg-white border border-slate-200 rounded-xl text-xs font-black text-slate-600 hover:bg-slate-100 transition-all">
            DISCOUNT
          </button>
        </div>

        <button 
          onClick={onCheckout}
          disabled={items.length === 0 || !totals.isValidHeads}
          className={cn(
            "w-full py-5 rounded-2xl font-black shadow-xl flex flex-col items-center justify-center transition-all active:scale-[0.98]",
            (items.length > 0 && !totals.isValidHeads) 
              ? "bg-rose-100 text-rose-600 border-2 border-rose-200 cursor-not-allowed" 
              : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-100"
          )}
        >
          {items.length > 0 && !totals.isValidHeads ? (
            <>
              <div className="flex items-center gap-2">
                <AlertCircle size={18} />
                <span>HEADCOUNT MISMATCH</span>
              </div>
              <p className="text-[8px] font-bold uppercase tracking-widest mt-1">
                GUEST ({totals.headcount}) ≠ SERVICE HEADS ({totals.serviceHeads})
              </p>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <CreditCard size={20} />
              PROCESS CHECKOUT
              <ChevronRight size={20} />
            </div>
          )}
        </button>
      </div>
    </div>
  );
}
