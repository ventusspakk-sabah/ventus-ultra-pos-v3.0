
import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, CreditCard, DollarSign, ArrowRight, CheckCircle2, Ticket, Printer, Smartphone } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CartItem } from '../../types';
import { buildHeadcountDisplay } from '../../lib/headcountDisplay';
import { cn, formatCurrency } from '../../lib/utils';
import VirtualKeypad from '../VirtualKeypad';

interface PaymentModalProps {
  items: CartItem[];
  onClose: () => void;
  onSuccess: () => void;
}

export default function PaymentModal({ items, onClose, onSuccess }: PaymentModalProps) {
  const { state } = useApp();
  const [activeMethod, setActiveMethod] = useState<string>('cash');
  const [received, setReceived] = useState<string>('');
  const [complete, setComplete] = useState(false);

  const subtotal = useMemo(() => items.reduce((acc, item) => acc + item.subtotal, 0), [items]);
  const tax = subtotal * state.settings.sstRate;
  const total = subtotal + tax;
  const change = Math.max(0, (parseFloat(received) || 0) - total);
  
  const guestBalance = useMemo(() => {
    const display = buildHeadcountDisplay(items.map((item) => ({
      quantity: item.quantity,
      male_count: item.male_count,
      female_count: item.female_count,
      count_as_head: item.count_as_head
    })));
    return {
      matched: display.totalGuests,
      expected: display.expectedGuests,
      male: display.totalMale,
      female: display.totalFemale,
      isValid: display.status === 'matched',
      badgeText: display.badgeText
    };
  }, [items]);

  const isValidAmount = activeMethod !== 'cash' || (parseFloat(received) || 0) >= total;
  const canSubmit = isValidAmount && guestBalance.isValid;

  const handleKeypad = (val: string) => {
    if (val === 'C') return setReceived('');
    if (val === '⌫') return setReceived(prev => prev.slice(0, -1));
    if (val === '.' && received.includes('.')) return;
    setReceived(prev => prev + val);
  };

  const handleProcess = () => {
    if (!canSubmit) return;
    setComplete(true);
    setTimeout(() => {
      onSuccess();
    }, 2000);
  };

  if (complete) {
    return (
      <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-[#07111f]">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center text-white"
        >
          <div className="w-24 h-24 bg-cyan-400/15 border border-cyan-400/20 rounded-full flex items-center justify-center mx-auto mb-6 text-cyan-300 shadow-2xl">
            <CheckCircle2 size={64} />
          </div>
          <h2 className="text-4xl font-black mb-2 tracking-tighter">付款成功</h2>
          <p className="text-slate-300 font-bold mb-8">此筆訂單已完成處理。</p>
          <div className="flex gap-4 justify-center">
             <button className="flex items-center gap-2 px-8 py-4 bg-white/10 hover:bg-white/20 rounded-2xl font-black transition-all border border-white/10">
                <Printer size={20} /> 重新列印
             </button>
             <button onClick={onSuccess} className="flex items-center gap-2 px-8 py-4 bg-cyan-300 text-slate-950 rounded-2xl font-black shadow-xl transition-all">
                下一筆交易
             </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-[#020617]/80 backdrop-blur-md">
      <motion.div
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-[#0f1728] text-slate-100 rounded-[40px] border border-slate-800 w-full max-w-6xl h-[85vh] flex overflow-hidden shadow-[0_28px_90px_rgba(2,6,23,0.55)]"
      >
        {/* Left: Summary */}
        <div className="w-[350px] bg-[#0b1220] border-r border-slate-800 p-10 flex flex-col">
          <div className="mb-10">
             <button onClick={onClose} className="p-3 bg-slate-900 rounded-2xl border border-slate-700 mb-6 hover:bg-slate-800 transition-all">
                <X size={24} />
             </button>
             <h2 className="text-2xl font-black tracking-tight text-slate-100">結帳付款</h2>
             <p className="text-xs font-bold text-slate-400">請先確認單據內容、人頭與收款方式是否正確</p>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto no-scrollbar">
            {items.map(item => (
              <div key={item.id} className="flex justify-between items-center text-sm">
                <div className="flex-1 min-w-0 pr-4">
                  <p className="font-bold text-slate-200 truncate">{item.service_name}</p>
                  <p className="text-[10px] font-bold text-slate-400">數量: {item.quantity}</p>
                </div>
                <span className="font-black text-slate-100 shrink-0">{formatCurrency(item.subtotal)}</span>
              </div>
            ))}
          </div>

          <div className="pt-8 mt-8 border-t-2 border-dashed border-slate-700 space-y-3">
             <div className="flex justify-between text-slate-400 font-bold uppercase tracking-widest text-[10px]">
                <span>SST 稅額</span>
                <span>{formatCurrency(tax)}</span>
             </div>
             <div className="flex justify-between items-baseline">
                <span className="text-slate-100 font-black text-xl">總額</span>
                <span className="text-3xl font-black text-cyan-300 tracking-tighter">{formatCurrency(total)}</span>
             </div>
          </div>
        </div>

        {/* Middle: Keypad */}
        <div className="flex-1 p-10 flex flex-col">
           <div className="mb-8">
              <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-3 text-center">輸入收款金額</p>
              <div className="bg-[#06101d] border border-slate-800 text-white rounded-3xl p-8 text-center text-5xl font-black tracking-tight relative overflow-hidden group">
                 <div className="absolute inset-0 bg-cyan-400 opacity-0 group-hover:opacity-10 transition-all" />
                 <span className="text-slate-500 font-bold mr-4">RM</span>
                 {received || '0.00'}
                 <motion.div 
                    animate={{ opacity: [1, 0] }}
                    transition={{ repeat: Infinity, duration: 0.8 }}
                    className="inline-block w-2 h-12 bg-cyan-400 ml-1 rounded-full translate-y-1" 
                  />
              </div>
           </div>

           <div className="flex-1 flex flex-col justify-center">
              <VirtualKeypad 
                onKeyPress={handleKeypad}
                onClear={() => setReceived('')}
                onBackspace={() => setReceived(prev => prev.slice(0, -1))}
                keys={[1, 2, 3, 4, 5, 6, 7, 8, 9, '.', 0, '⌫']}
              />
           </div>
           
           <div className="grid grid-cols-4 gap-3 mt-4">
              {[10, 20, 50, 100].map(val => (
                <button 
                  key={val}
                  onClick={() => setReceived((total + val).toFixed(2))}
                  className="py-4 bg-cyan-400/10 hover:bg-cyan-400/15 text-cyan-200 font-black rounded-2xl transition-all border border-cyan-400/15"
                >
                  +{val}
                </button>
              ))}
           </div>
        </div>

        {/* Right: Payment Method */}
        <div className="w-[380px] border-l border-slate-800 p-10 flex flex-col">
           <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-6">Settlement Method</p>
           
           <div className="grid grid-cols-2 gap-3 mb-10">
              {state.paymentMethods.map(method => (
                <button
                  key={method.id}
                  onClick={() => setActiveMethod(method.id)}
                  className={cn(
                    "flex flex-col items-center justify-center p-6 rounded-3xl border-2 transition-all gap-2",
                    activeMethod === method.id 
                      ? "bg-cyan-400/15 border-cyan-400/30 text-cyan-200 shadow-xl shadow-cyan-950/20" 
                      : "bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-600"
                  )}
                >
                  <span className="text-3xl">{method.icon}</span>
                    <span className="text-[10px] font-black uppercase tracking-wider">{method.name}</span>
                </button>
              ))}
           </div>

           <div className="flex-1">
             <div className="bg-emerald-400/10 border-2 border-emerald-400/15 rounded-3xl p-6 mb-6">
                <p className="text-emerald-500 text-[10px] font-black uppercase tracking-widest mb-1">應找零</p>
                <div className="flex items-center justify-between">
                   <span className="text-emerald-600 font-black text-3xl">{formatCurrency(change)}</span>
                   <DollarSign className="text-emerald-300" size={32} />
                </div>
             </div>

             {!guestBalance.isValid && (
                <div className="bg-rose-400/10 border-2 border-rose-400/15 rounded-3xl p-6 mb-6">
                   <p className="text-rose-500 text-[10px] font-black uppercase tracking-widest mb-1">人頭不匹配</p>
                   <div className="flex items-center justify-between">
                      <span className="text-rose-600 font-black text-xs uppercase tracking-tight">
                         目前 {guestBalance.matched} / 應有 {guestBalance.expected}
                      </span>
                      <Smartphone className="text-rose-300" size={24} />
                   </div>
                </div>
              )}
             <div className="grid grid-cols-3 gap-3 mb-6">
               <div className="bg-blue-400/10 border border-blue-400/15 rounded-2xl p-4 text-center">
                 <div className="text-[9px] font-black text-blue-500 uppercase tracking-widest">男 M</div>
                 <div className="text-2xl font-black text-blue-700 mt-1">{guestBalance.male}</div>
               </div>
               <div className="bg-rose-400/10 border border-rose-400/15 rounded-2xl p-4 text-center">
                 <div className="text-[9px] font-black text-rose-500 uppercase tracking-widest">女 F</div>
                 <div className="text-2xl font-black text-rose-700 mt-1">{guestBalance.female}</div>
               </div>
               <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4 text-center">
                 <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">應有</div>
                 <div className="text-2xl font-black text-slate-100 mt-1">{guestBalance.expected}</div>
               </div>
             </div>

             <div className="space-y-3">
               <button className="w-full flex items-center justify-between px-6 py-4 bg-slate-900 border border-slate-700 rounded-2xl text-slate-400 font-bold text-sm">
                  <div className="flex items-center gap-2">
                    <Smartphone size={18} />
                    <span>付款參考號（選填）</span>
                  </div>
                  <ChevronRight size={16} />
               </button>
               <button className="w-full flex items-center justify-between px-6 py-4 bg-slate-900 border border-slate-700 rounded-2xl text-slate-400 font-bold text-sm">
                  <div className="flex items-center gap-2">
                    <Ticket size={18} />
                    <span>套用優惠 / 核銷</span>
                  </div>
                  <ChevronRight size={16} />
               </button>
             </div>
           </div>

           <button
              onClick={handleProcess}
              disabled={!canSubmit}
              className={cn(
                "w-full py-6 rounded-[2rem] font-black text-xl shadow-2xl flex items-center justify-center gap-3 active:scale-[0.98] transition-all",
                canSubmit 
                  ? "bg-cyan-300 hover:bg-cyan-200 text-slate-950" 
                  : "bg-rose-400/10 text-rose-300 border-2 border-rose-400/15 cursor-not-allowed uppercase"
              )}
            >
              {canSubmit ? (
                <>確認付款 <ArrowRight size={24} /></>
              ) : (
                !guestBalance.isValid ? <>人頭不匹配</> : <>金額不足</>
              )}
            </button>
        </div>
      </motion.div>
    </div>
  );
}

function ChevronRight(props: any) {
  return <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
}
