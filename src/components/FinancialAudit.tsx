
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { motion, AnimatePresence } from 'motion/react';
import { Wallet, Shield, Receipt, ArrowRight, Calculator, X, Save, AlertCircle } from 'lucide-react';
import { formatCurrency, cn } from '../lib/utils';
import SecurityPinModal from './modals/SecurityPinModal';

export default function FinancialAudit() {
  const { state, dispatch } = useApp();
  const [activeModal, setActiveModal] = useState<'expense' | 'drop' | null>(null);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<() => void>(() => {});

  const [expenseData, setExpenseData] = useState({ amount: '', note: '', category: 'Supplies' });
  const [dropData, setDropData] = useState({ actual_cash: '', denominations: { r100: 0, r50: 0, r20: 0, r10: 0, r5: 0, r1: 0 } });

  const todayStr = new Date().toLocaleDateString();
  const todayVouchers = state.vouchers.filter(v => 
    new Date(v.timestamp).toLocaleDateString() === todayStr
  );
  
  const totalPayouts = todayVouchers
    .filter(v => v.type === 'Payout' || v.type === 'Withdrawal' || v.type === 'Refund')
    .reduce((sum, v) => sum + v.amount, 0);

  const handleExpenseSubmit = () => {
    setActiveModal(null);
    setPendingAction(() => () => {
       const voucher = {
         id: Math.random().toString(36).substr(2, 9),
         type: 'Payout' as any,
         amount: parseFloat(expenseData.amount),
         timestamp: new Date().toISOString(),
         note: `EXPENSE [${expenseData.category}]: ${expenseData.note}`,
         operator: state.user?.name || 'Manager'
       };
       dispatch({ type: 'ADD_VOUCHER', payload: voucher });
       setExpenseData({ amount: '', note: '', category: 'Supplies' });
    });
    setIsPinModalOpen(true);
  };

  const handleDropSubmit = () => {
    setActiveModal(null);
    setPendingAction(() => () => {
       // logic for blind drop
       console.log("Blind drop authorized", dropData);
       setDropData({ actual_cash: '', denominations: { r100: 0, r50: 0, r20: 0, r10: 0, r5: 0, r1: 0 } });
    });
    setIsPinModalOpen(true);
  };

  return (
    <div className="flex-1 flex flex-col bg-[#0F172A] overflow-hidden text-slate-200">
      <header className="p-8 bg-black/40 border-b border-white/5 flex justify-between items-center shrink-0 z-10 backdrop-blur-xl">
        <div className="flex items-center gap-6">
          <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center text-white shadow-lg text-2xl border border-white/10">⚖️</div>
          <div>
            <h2 className="text-2xl font-black text-white tracking-tight uppercase">Financial Audit & EOD Control</h2>
            <p className="text-[10px] text-blue-400 font-black uppercase tracking-[0.2em] mt-1">Terminal reconciliation and cash flow monitoring</p>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-10 space-y-10 no-scrollbar">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <motion.button 
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveModal('expense')}
            className="relative overflow-hidden bg-gradient-to-br from-rose-900/80 to-slate-900 border border-rose-500/30 p-10 rounded-[40px] flex flex-col items-start justify-between shadow-2xl group transition-all"
          >
            <div className="w-16 h-16 bg-rose-500/20 text-rose-400 rounded-full flex items-center justify-center text-3xl mb-8 group-hover:scale-110 transition-transform">💸</div>
            <div className="text-left relative z-10">
              <h3 className="text-2xl font-black text-white mb-1">RECORD CASH PAYOUT</h3>
              <p className="text-xs text-rose-300/70 font-bold uppercase tracking-widest">Petty Cash, Supplies or Salary Advance</p>
            </div>
            <div className="absolute right-[-20px] bottom-[-30px] text-9xl opacity-5 rotate-12 pointer-events-none">💸</div>
          </motion.button>

          <motion.button 
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveModal('drop')}
            className="relative overflow-hidden bg-gradient-to-br from-blue-900/80 to-slate-900 border border-blue-500/30 p-10 rounded-[40px] flex flex-col items-start justify-between shadow-2xl group transition-all"
          >
            <div className="w-16 h-16 bg-blue-500/20 text-blue-400 rounded-full flex items-center justify-center text-3xl mb-8 group-hover:scale-110 transition-transform">🔒</div>
            <div className="text-left relative z-10">
              <h3 className="text-2xl font-black text-white mb-1 text-left">TERMINAL BLIND DROP</h3>
              <p className="text-xs text-blue-300/70 font-bold uppercase tracking-widest text-left">Mandatory physical cash count reconciliation</p>
            </div>
            <div className="absolute right-[-20px] bottom-[-30px] text-9xl opacity-5 rotate-12 pointer-events-none">⚖️</div>
          </motion.button>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-[40px] p-10 backdrop-blur-sm shadow-xl">
          <div className="flex justify-between items-end mb-8 border-b border-white/10 pb-6">
            <div>
              <h4 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-3">
                <Receipt size={20} className="text-rose-500" /> TODAY'S PETTY CASH LEDGER
              </h4>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Authorized outflows from terminal</p>
            </div>
            <div className="text-right">
              <span className="text-[9px] text-slate-400 font-black uppercase tracking-[0.2em] block mb-1">Total Daily Payouts</span>
              <span className="text-3xl font-black text-rose-400 tracking-tighter">{formatCurrency(totalPayouts)}</span>
            </div>
          </div>
          
          <div className="space-y-4">
            {todayVouchers.length === 0 ? (
              <div className="text-center py-20 text-slate-600">
                <p className="text-[10px] font-black uppercase tracking-[0.2em]">Zero terminal payouts recorded today</p>
              </div>
            ) : (
              todayVouchers.map((v, i) => (
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  key={v.id} 
                  className="bg-black/40 border border-white/5 p-6 rounded-2xl flex justify-between items-center hover:bg-black/60 transition-colors group"
                >
                  <div className="flex items-center gap-6">
                    <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center text-xl border border-white/10 group-hover:border-rose-500/50 transition-colors">🛍️</div>
                    <div>
                      <p className="text-base font-black text-white mb-0.5 uppercase tracking-tight">{v.note}</p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                        {v.type} • {new Date(v.timestamp).toLocaleTimeString()} • Auth: {v.operator}
                      </p>
                    </div>
                  </div>
                  <span className="text-rose-400 font-black text-xl tracking-tighter">- {formatCurrency(v.amount)}</span>
                </motion.div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Expense Modal */}
      <AnimatePresence>
        {activeModal === 'expense' && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
             <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setActiveModal(null)}
              className="absolute inset-0 bg-slate-900/90 backdrop-blur-md" 
             />
             <motion.div 
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-xl bg-slate-900 border border-white/10 rounded-[48px] overflow-hidden shadow-2xl p-12"
             >
                <div className="flex justify-between items-center mb-10">
                   <h3 className="text-3xl font-black uppercase tracking-tight">Record Payout</h3>
                   <button onClick={() => setActiveModal(null)} className="p-3 bg-white/5 rounded-full hover:bg-white/10"><X /></button>
                </div>

                <div className="space-y-8">
                   <div className="grid grid-cols-2 gap-8">
                      <div>
                         <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Amount (RM)</label>
                         <input 
                          type="number" 
                          value={expenseData.amount}
                          onChange={e => setExpenseData({...expenseData, amount: e.target.value})}
                          placeholder="0.00" 
                          className="w-full bg-white/5 border border-white/10 p-6 rounded-3xl text-3xl font-black outline-none focus:border-rose-500 transition-all"
                         />
                      </div>
                      <div>
                         <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Category</label>
                         <select 
                          value={expenseData.category}
                          onChange={e => setExpenseData({...expenseData, category: e.target.value})}
                          className="w-full h-[82px] bg-white/5 border border-white/10 p-6 rounded-3xl font-black uppercase text-sm outline-none focus:border-rose-500 transition-all"
                         >
                            <option value="Supplies">Supplies</option>
                            <option value="Advanced Salary">Advanced Salary</option>
                            <option value="Repair">Repair / Maintenance</option>
                            <option value="Others">Others</option>
                         </select>
                      </div>
                   </div>
                   <div>
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Description / Note (Mandatory)</label>
                      <textarea 
                        rows={4}
                        value={expenseData.note}
                        onChange={e => setExpenseData({...expenseData, note: e.target.value})}
                        className="w-full bg-white/5 border border-white/10 p-6 rounded-3xl font-bold outline-none focus:border-rose-500 transition-all no-scrollbar"
                      />
                   </div>
                   <button 
                    disabled={!expenseData.amount || !expenseData.note}
                    onClick={handleExpenseSubmit}
                    className="w-full py-6 bg-rose-600 rounded-[2.5rem] font-black text-sm uppercase tracking-[0.2em] shadow-xl shadow-rose-900/20 hover:bg-rose-700 transition-all flex items-center justify-center gap-4 disabled:opacity-30"
                   >
                     <Save size={20} /> Authorize & Sync Payout
                   </button>
                </div>
             </motion.div>
          </div>
        )}
      </AnimatePresence>

      <SecurityPinModal 
        isOpen={isPinModalOpen}
        onClose={() => setIsPinModalOpen(false)}
        onSuccess={() => {
           pendingAction();
           setIsPinModalOpen(false);
        }}
        title="AUDIT AUTHORIZATION"
        description="Superior PIN required to register financial record in ledger."
      />
    </div>
  );
}
