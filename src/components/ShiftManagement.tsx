
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { motion } from 'motion/react';
import { LogOut, Play, Calculator, Wallet } from 'lucide-react';
import { formatCurrency } from '../lib/utils';

export default function ShiftManagement() {
  const { state, dispatch } = useApp();
  const [cash, setCash] = useState('');
  const [loading, setLoading] = useState(false);

  const handleStartShift = () => {
    setLoading(true);
    setTimeout(() => {
      const newShift = {
        id: 'SH-' + Date.now(),
        cashier_id: state.user!.id,
        cashier_name: state.user!.name,
        store_id: state.user!.store_id,
        opened_at: new Date().toISOString(),
        opening_cash: parseFloat(cash) || 0,
        status: 'open' as const
      };
      
      dispatch({ type: 'SET_SHIFT', payload: newShift });
      localStorage.setItem('ventus_shift', JSON.stringify(newShift));
      setLoading(false);
    }, 1000);
  };

  const handleEndShift = () => {
    if (confirm('AUTHORIZATION REQUIRED: Permanently close current shift and lock terminal?')) {
      const closingShift = {
        ...state.currentShift!,
        closed_at: new Date().toISOString(),
        status: 'closed' as const,
        closing_cash: parseFloat(cash) || 0
      };
      
      // Calculate total sales in shift (simplified for now)
      const shiftSales = state.orders.filter(o => 
        !o.is_void && 
        new Date(o.created_at) > new Date(state.currentShift!.opened_at)
      ).reduce((sum, o) => sum + o.final_amount, 0);

      dispatch({ type: 'SET_SHIFT', payload: null });
      localStorage.removeItem('ventus_shift');
      alert(`SHIFT CLOSED SUCCESSFULLY\nTotal Sales Registered: ${formatCurrency(shiftSales)}\nSystem locked for reconciliation.`);
      setCash('');
    }
  };

  if (state.currentShift && state.currentShift.status === 'open') {
    return (
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="min-h-screen bg-slate-50 flex items-center justify-center p-6"
      >
        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl overflow-hidden border border-slate-100 flex flex-col md:flex-row">
          <div className="w-full md:w-1/3 bg-slate-900 p-12 text-white flex flex-col justify-between">
            <div>
               <div className="w-16 h-16 bg-rose-500 rounded-3xl flex items-center justify-center text-3xl mb-8 shadow-lg shadow-rose-500/20">🔒</div>
               <h2 className="text-4xl font-black tracking-tight mb-2 uppercase">End Session</h2>
               <p className="text-slate-400 text-sm font-bold uppercase tracking-widest opacity-60">Reconcile drawer and finalize ledger</p>
            </div>
            
            <div className="space-y-6 pt-10 border-t border-white/5">
               <div className="flex justify-between items-center text-xs font-black uppercase tracking-[0.2em] text-slate-500">
                  <span>Shift ID</span>
                  <span className="text-white">{state.currentShift.id.slice(-8)}</span>
               </div>
               <div className="flex justify-between items-center text-xs font-black uppercase tracking-[0.2em] text-slate-500">
                  <span>Opened At</span>
                  <span className="text-white">{new Date(state.currentShift.opened_at).toLocaleTimeString()}</span>
               </div>
               <div className="flex justify-between items-center text-xs font-black uppercase tracking-[0.2em] text-slate-500">
                  <span>Cashier UID</span>
                  <span className="text-white">{state.user?.id.slice(-6)}</span>
               </div>
            </div>
          </div>

          <div className="flex-1 p-12 bg-white">
            <div className="mb-10 p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100">
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Verified Operator</p>
               <h3 className="text-3xl font-black text-slate-800 tracking-tight uppercase">{state.user?.name}</h3>
            </div>

            <div className="space-y-10">
               <div>
                  <label className="block text-xs font-black text-slate-500 uppercase tracking-[0.2em] mb-6">
                    Declare Physical Cash Count RM
                  </label>
                  <div className="relative group">
                    <span className="absolute left-10 top-1/2 -translate-y-1/2 text-5xl font-black text-slate-200 group-focus-within:text-rose-500 transition-colors">RM</span>
                    <input
                      type="number"
                      value={cash}
                      onChange={e => setCash(e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-slate-100 border-none rounded-[3rem] pl-28 pr-12 py-10 text-6xl font-black text-slate-900 focus:bg-white focus:ring-8 ring-rose-500/10 transition-all outline-none"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-6 bg-red-50 p-4 rounded-2xl border border-red-100 flex items-center gap-3">
                     <span className="text-lg">⚠️</span>
                     Incorrect declarations will trigger an automated audit flag in Shift Summary.
                  </p>
               </div>

               <button
                onClick={handleEndShift}
                className="w-full bg-rose-600 hover:bg-rose-700 text-white py-10 rounded-[3rem] font-black text-xl shadow-2xl shadow-rose-200 transition-all active:scale-95 uppercase tracking-widest"
               >
                 Close Terminal & Print Summary
               </button>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="min-h-screen bg-slate-50 flex items-center justify-center p-6"
    >
      <div className="bg-white rounded-3xl shadow-xl w-full max-w-2xl overflow-hidden border border-slate-100">
        <div className="flex border-b border-slate-100">
          <div className="w-1/3 bg-indigo-600 p-10 text-white flex flex-col justify-between">
            <div>
              <h2 className="text-3xl font-black tracking-tight mb-2">SHIFT CONTROL</h2>
              <p className="text-indigo-100 text-sm opacity-80">Initialize your terminal for the current work session.</p>
            </div>
            
            <div className="space-y-4">
              <div className="bg-white/10 rounded-2xl p-4 flex items-center gap-3">
                <Wallet className="text-white" size={24} />
                <div>
                  <p className="text-[10px] uppercase font-bold opacity-60">Terminal ID</p>
                  <p className="text-sm font-mono">TMB-KL-001</p>
                </div>
              </div>
              <button 
                onClick={() => dispatch({ type: 'SET_USER', payload: null })}
                className="flex items-center gap-2 text-indigo-100 hover:text-white text-sm font-bold transition-colors"
              >
                <LogOut size={18} /> Switch User
              </button>
            </div>
          </div>

          <div className="flex-1 p-10">
            <div className="mb-8">
              <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Authenticated Cashier</p>
              <h3 className="text-2xl font-bold text-slate-800">{state.user?.name}</h3>
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
                  <Calculator size={18} className="text-indigo-600" /> Opening Cash Drawer RM
                </label>
                <div className="relative">
                  <span className="absolute left-6 top-1/2 -translate-y-1/2 text-2xl font-bold text-slate-300">RM</span>
                  <input
                    type="number"
                    value={cash}
                    onChange={e => setCash(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-3xl pl-20 pr-8 py-6 text-4xl font-black text-indigo-600 focus:border-indigo-500 focus:bg-white transition-all outline-none"
                    autoFocus
                  />
                </div>
                <p className="text-xs text-slate-400 mt-4 leading-relaxed">
                  Please count the physical cash in your drawer. Accurate opening balance is critical for reconciliation.
                </p>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {[10, 50, 100, 200].map(val => (
                  <button 
                    key={val}
                    onClick={() => setCash(val.toString())}
                    className="py-3 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 rounded-xl font-bold text-slate-600 transition-all"
                  >
                    +{val}
                  </button>
                ))}
              </div>

              <button
                onClick={handleStartShift}
                disabled={loading}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white py-5 rounded-3xl font-black shadow-2xl flex items-center justify-center gap-3 active:scale-[0.98] transition-all mt-8"
              >
                {loading ? 'Initializing...' : (
                  <>
                    <Play className="fill-white" size={24} />
                    OPEN TERMINAL
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
