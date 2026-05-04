
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShieldCheck, History, CreditCard, DollarSign, Wallet, Plus, Minus, Keyboard, ChevronRight, CheckCircle2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { buildHeadcountDisplay } from '../lib/headcountDisplay';
import { VirtualKeypad } from './Components';

export const ShiftOverlay = ({ isOpen, isShiftOpen, currentShift, onConfirm, onCancel }: any) => {
  const [cash, setCash] = useState('');
  const [remark, setRemark] = useState('');
  const [showKeypad, setShowKeypad] = useState(false);

  if (!isOpen) return null;

  const expectedCash = isShiftOpen && currentShift ? (currentShift.initialCash || 0) + (currentShift.cashSales || 0) : 0;
  const actualCashNum = parseFloat(cash || '0');
  const diff = isShiftOpen ? actualCashNum - expectedCash : 0;
  const hasDiff = isShiftOpen && Math.abs(diff) > 0.01;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-md">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-[3rem] w-full max-w-sm p-10 shadow-2xl text-center">
        <div className="w-24 h-24 bg-violet-100 text-violet-600 rounded-[2rem] flex items-center justify-center mx-auto mb-8 shadow-inner">
          <History size={48} />
        </div>
        <h2 className="text-2xl font-black mb-2 text-slate-800">{isShiftOpen ? "結束當前班次？" : "開始新班次"}</h2>
        <p className="text-slate-400 text-xs mb-8 uppercase tracking-widest font-bold leading-relaxed">{isShiftOpen ? "請清點抽屜中的實際現金總額" : "請輸入今日開盤的初始現金"}</p>
        
        {isShiftOpen && (
          <div className="mb-6 p-4 bg-slate-50 rounded-2xl border border-slate-100 flex justify-between items-center">
            <div className="text-left">
              <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest">系統應收 (Expected)</div>
              <div className="text-lg font-black text-slate-900">RM {expectedCash.toFixed(2)}</div>
            </div>
            <div className="text-right">
              <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest">結班差異</div>
              <div className={cn("text-lg font-black", diff === 0 ? "text-slate-400" : diff > 0 ? "text-emerald-500" : "text-rose-500")}>
                {diff > 0 ? '+' : ''}{diff.toFixed(2)}
              </div>
            </div>
          </div>
        )}

        <button 
          onClick={() => setShowKeypad(true)}
          className="w-full h-24 mb-6 flex flex-col items-center justify-center bg-slate-50 border-2 border-slate-100 rounded-3xl group hover:border-violet-200 transition-all"
        >
          <div className="text-[10px] font-black text-slate-400 mb-1">實際清點金額 (ACTUAL CASH)</div>
          <div className="text-4xl font-black font-mono tracking-tighter text-slate-900">
            RM {actualCashNum.toFixed(2)}
          </div>
        </button>

        {hasDiff && (
          <div className="mb-8 space-y-2 text-left">
            <label className="text-[10px] font-black text-rose-500 uppercase tracking-widest ml-2">差異說明 *</label>
            <textarea 
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="例如：找零誤差 / 購買門店用品 / 備用金調整"
              className="w-full h-20 bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs font-bold outline-none focus:ring-2 focus:ring-rose-200 transition-all"
            />
          </div>
        )}

        <div className="space-y-4">
          <button 
            disabled={!cash || (hasDiff && !remark)}
            onClick={() => { onConfirm(actualCashNum, remark); setCash(''); setRemark(''); }} 
            className="w-full py-5 bg-violet-600 text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-violet-200 hover:bg-violet-700 disabled:opacity-30 transition-all"
          >
            {isShiftOpen ? "確認結班" : "開始班次"}
          </button>
          <button onClick={onCancel} className="w-full py-2 text-slate-400 font-bold text-[10px] uppercase tracking-[0.2em] hover:text-rose-500 transition-colors">暫不處理</button>
        </div>

        <AnimatePresence>
          {showKeypad && (
            <VirtualKeypad 
              value={cash} 
              onChange={setCash} 
              onConfirm={() => setShowKeypad(false)} 
              onCancel={() => { setCash(''); setShowKeypad(false); }}
              title="輸入班次現金金額"
            />
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

export const PaxModal = ({ isOpen, item, onConfirm, onCancel }: any) => {
  const [m, setM] = useState(0);
  const [f, setF] = useState(0);
  if (!isOpen || !item) return null;
  
  return (
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-6 bg-black/60 backdrop-blur-md">
      <motion.div initial={{ y: 100 }} animate={{ y: 0 }} className="bg-white rounded-[3rem] w-full max-w-sm p-8 shadow-2xl transition-all">
        <div className="text-center mb-8">
          <span className="text-[10px] font-black opacity-30 uppercase tracking-[0.2em] mb-1 block">Quick Add</span>
          <h2 className="text-xl font-black">{item.name}</h2>
          <p className="text-slate-400 text-[10px] mt-1 font-bold uppercase tracking-widest opacity-60">請設定男女人數</p>
        </div>

        <div className="grid grid-cols-2 gap-6 mb-10">
          <div className="space-y-3">
             <div className="w-full h-24 bg-blue-50 rounded-3xl flex items-center justify-center text-blue-600 font-black text-3xl border-2 border-blue-100 shadow-inner">
               {m} <span className="text-xs ml-1 opacity-40">M</span>
             </div>
             <div className="flex gap-2">
               <button onClick={() => setM(Math.max(0, m - 1))} className="flex-1 h-16 bg-slate-100 rounded-2xl flex items-center justify-center active:scale-90 transition-all"><Minus size={18}/></button>
               <button onClick={() => setM(m + 1)} className="flex-1 h-16 bg-slate-100 rounded-2xl flex items-center justify-center active:scale-90 transition-all"><Plus size={18}/></button>
             </div>
          </div>
          <div className="space-y-3">
             <div className="w-full h-24 bg-rose-50 rounded-3xl flex items-center justify-center text-rose-600 font-black text-3xl border-2 border-rose-100 shadow-inner">
               {f} <span className="text-xs ml-1 opacity-40">F</span>
             </div>
             <div className="flex gap-2">
               <button onClick={() => setF(Math.max(0, f - 1))} className="flex-1 h-16 bg-slate-100 rounded-2xl flex items-center justify-center active:scale-90 transition-all"><Minus size={18}/></button>
               <button onClick={() => setF(f + 1)} className="flex-1 h-16 bg-slate-100 rounded-2xl flex items-center justify-center active:scale-90 transition-all"><Plus size={18}/></button>
             </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <button onClick={onCancel} className="py-5 bg-slate-100 text-slate-500 rounded-2xl font-black text-xs uppercase tracking-widest">取消</button>
          <button 
            disabled={m + f === 0}
            onClick={() => { onConfirm(m, f); setM(0); setF(0); }} 
            className="py-5 bg-violet-600 text-white rounded-2xl font-black text-xs uppercase shadow-xl shadow-violet-200 disabled:opacity-30 tracking-widest"
          >
            確認添加
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export const PaymentOverlay = ({ isOpen, state, order, customers, onAddLine, onFinish, onClose }: any) => {
  const [inputAmt, setInputAmt] = useState('');
  const [showKeypad, setShowKeypad] = useState(false);
  const [showCommSplit, setShowCommSplit] = useState(false);
  const [manualComms, setManualComms] = useState<any>({});
  
  const customer = React.useMemo(() => {
    if (!order?.customerId || !customers) return null;
    return customers.find((c: any) => c.id === order.customerId);
  }, [order?.customerId, customers]);

  // Initialize commissions when order is available
  React.useEffect(() => {
    if (order && order.items) {
      const initial: any = {};
      order.items.forEach((item: any) => {
        if (item.assignedStaff) {
          item.assignedStaff.forEach((s: any) => {
            // Calculate a default suggestion maybe?
            // For now, start at 0 or empty for manual
            if (!initial[s.staffId]) initial[s.staffId] = ''; 
          });
        }
      });
      setManualComms(initial);
    }
  }, [order]);

  if (!isOpen) return null;
  
  const balance = Math.max(0, state.total - state.paid);
  const change = state.paid > state.total ? state.paid - state.total : 0;

  const handleFinish = () => {
    const finalComms = showCommSplit ? Object.keys(manualComms).reduce((acc: any, id) => {
      acc[id] = parseFloat(manualComms[id] || '0');
      return acc;
    }, {}) : null;
    onFinish(finalComms);
  };

  const METHODS = [
    { id: 'CASH', name: '現金 (Cash)', icon: <DollarSign size={24}/>, color: 'bg-emerald-50 text-emerald-600', borderColor: 'hover:border-emerald-500' },
    { id: 'CARD', name: '銀行卡 (Card)', icon: <CreditCard size={24}/>, color: 'bg-blue-50 text-blue-600', borderColor: 'hover:border-blue-500' },
    { id: 'WALLET', name: '會員錢包 (Wallet)', icon: <Wallet size={24}/>, color: 'bg-violet-50 text-violet-600', borderColor: 'hover:border-violet-500' },
    { id: 'TRANSFER', name: '轉賬/掃碼 (Transfer)', icon: <CheckCircle2 size={24}/>, color: 'bg-amber-50 text-amber-600', borderColor: 'hover:border-amber-500' }
  ];

  const handlePaymentMethod = (m: any) => {
    if (m.id === 'WALLET') {
      if (!order?.customerId) {
        alert("請先選擇會員以使用錢包支付");
        return;
      }
      const maxAvailable = customer?.wallet_balance || 0;
      if (maxAvailable <= 0) {
        alert("該會員錢包餘額為 0");
        return;
      }
      const needed = balance;
      const canPay = Math.min(needed, maxAvailable);
      
      onAddLine('WALLET', canPay);
      
      if (maxAvailable < needed) {
        alert(`餘額不足支付全額 (僅餘 RM ${maxAvailable.toFixed(2)})，已扣除餘額。剩餘 RM ${(needed - maxAvailable).toFixed(2)} 請選擇其他支付方式。`);
      }
    } else {
      const amt = parseFloat(inputAmt || '0');
      if (amt <= 0) {
        alert("請輸入支付金額");
        return;
      }
      onAddLine(m.id, amt);
      setInputAmt('');
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex flex-col bg-slate-50 overflow-hidden">
      <header className="h-20 flex items-center justify-between px-8 bg-white border-b shrink-0">
        <button onClick={onClose} className="p-3 bg-slate-100 rounded-2xl active:scale-90 transition-all"><X size={24}/></button>
        <span className="font-black text-xs uppercase tracking-widest text-slate-400">結帳付款 (PAYMENT)</span>
        <div className="w-12 h-12 rounded-full border-4 border-slate-50 flex items-center justify-center font-black text-xs text-slate-300">{(state.paid / state.total * 100).toFixed(0)}%</div>
      </header>
      
      <div className="p-8 flex-1 flex flex-col overflow-y-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 h-full">
          <div className="flex flex-col gap-6">
            <div className="bg-white rounded-[2.5rem] p-10 shadow-sm border border-slate-100 flex flex-col items-center justify-center text-center">
              <span className="text-[10px] font-black opacity-30 uppercase tracking-widest">{change > 0 ? "Change to Return" : "Remaining Balance"}</span>
              <motion.div 
                key={balance}
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className={cn("text-6xl font-black font-mono tracking-tighter mt-4 leading-none mb-4", change > 0 ? "text-emerald-500" : "text-violet-600")}
              >
                RM {((change > 0 ? change : balance) || 0).toFixed(2)}
              </motion.div>
              <div className="flex gap-4 pt-6 border-t border-slate-50 w-full mt-2">
                 <div className="flex-1">
                <div className="text-[10px] font-black opacity-30 uppercase">應收總額</div>
                    <div className="font-bold font-mono">RM {(state?.total || 0).toFixed(2)}</div>
                 </div>
                 <div className="flex-1">
                    <div className="text-[8px] font-black opacity-30 uppercase">已收金額</div>
                    <div className="font-bold font-mono text-emerald-500">RM {(state?.paid || 0).toFixed(2)}</div>
                 </div>
              </div>
            </div>

            <div className="flex-1 bg-white rounded-[2.5rem] border border-slate-100 p-8 flex flex-col">
              <h4 className="text-[10px] font-black opacity-30 uppercase tracking-[0.2em] mb-4">Payment Log</h4>
              <div className="flex-1 overflow-y-auto space-y-3">
                 {state.lines.map((l:any, idx:number) => (
                    <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} key={idx} className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border border-slate-100 font-black">
                      <span className="text-[10px] text-slate-500 uppercase tracking-widest">{l.method}</span>
                      <span className="font-mono text-sm tracking-tight">RM {(l.amt || 0).toFixed(2)}</span>
                    </motion.div>
                  ))}
                  {state.lines.length === 0 && <div className="h-full flex items-center justify-center text-slate-300 italic text-[10px] font-bold uppercase tracking-widest">目前尚未記錄任何支付分錄</div>}
              </div>

              {order && order.items && (
                <div className="mt-4 pt-4 border-t">
                  <button 
                    onClick={() => setShowCommSplit(!showCommSplit)}
                    className={cn("w-full py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all", showCommSplit ? "bg-amber-50 text-amber-600 border border-amber-200" : "bg-slate-100 text-slate-400")}
                  >
                    {showCommSplit ? "取消手動分配" : "手動分配提成 (COMMISSION SPLIT)"}
                  </button>

                  <AnimatePresence>
                    {showCommSplit && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden mt-4 space-y-3">
                         {Object.keys(manualComms).map(id => (
                           <div key={id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                              <span className="text-[10px] font-bold text-slate-500">{order.items.flatMap((i:any) => i.assignedStaff || []).find((s:any) => s.staffId === id)?.name || id}</span>
                              <div className="flex items-center gap-2">
                                <span className="text-[9px] font-black opacity-30">RM</span>
                                <input 
                                  type="number" 
                                  value={manualComms[id]} 
                                  onChange={e => setManualComms({...manualComms, [id]: e.target.value})}
                                  className="w-20 bg-white border border-slate-100 rounded-lg p-2 text-right font-mono text-xs font-black outline-none focus:ring-1 focus:ring-amber-500"
                                  placeholder="0.00"
                                />
                              </div>
                           </div>
                         ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              <button 
                onClick={handleFinish} 
                disabled={state.paid < state.total} 
                className={cn("w-full py-6 mt-6 rounded-[2rem] font-black text-sm uppercase tracking-[0.2em] transition-all", state.paid >= state.total ? "bg-slate-900 text-white shadow-2xl shadow-slate-200" : "bg-slate-200 text-slate-400 cursor-not-allowed")}
              >
                完成結帳 (CHECKOUT)
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-6">
            <button 
              onClick={() => setShowKeypad(true)}
              className="bg-white rounded-[2.5rem] p-10 border-2 border-slate-100 flex flex-col items-center hover:border-violet-300 transition-all group"
            >
              <div className="text-[10px] font-black opacity-30 uppercase mb-2 tracking-[0.2em]">Enter Payment Amount</div>
              <div className="text-5xl font-black font-mono tracking-tighter text-slate-900">
                RM {parseFloat(inputAmt || '0').toFixed(2)}
                <Keyboard size={24} className="inline ml-4 opacity-10 group-hover:opacity-30 transition-opacity" />
              </div>
            </button>

            <div className="grid grid-cols-4 gap-3">
               {[10, 20, 50, 100].map(n => (
                 <button key={n} onClick={() => setInputAmt(n.toString())} className="h-14 bg-white border border-slate-100 rounded-2xl font-black text-xs hover:border-violet-500 hover:bg-violet-50 transition-all shadow-sm active:scale-90">+{n}</button>
               ))}
               <button onClick={() => setInputAmt(balance.toFixed(2))} className="col-span-4 h-12 bg-violet-50 text-violet-600 rounded-xl font-black text-[10px] uppercase tracking-widest border border-violet-100">Pay Exact Balance (RM {balance.toFixed(2)})</button>
            </div>

              <div className="grid grid-cols-2 gap-4">
                {METHODS.map(m => (
                  <button 
                    key={m.id} 
                    disabled={parseFloat(inputAmt || '0') <= 0 && m.id !== 'WALLET'}
                    onClick={() => handlePaymentMethod(m)} 
                    className={cn(
                      "h-32 rounded-[2.5rem] border flex flex-col items-center justify-center gap-3 transition-all active:scale-95 bg-white shadow-sm", 
                      (parseFloat(inputAmt || '0') > 0 || m.id === 'WALLET') ? cn("opacity-100", m.borderColor) : "opacity-30"
                    )}
                  >
                    <div className={cn("p-4 rounded-2xl", m.color)}>{m.icon}</div>
                    <span className="font-black text-[10px] uppercase tracking-widest">{m.name}</span>
                  </button>
                ))}
              </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showKeypad && (
          <VirtualKeypad 
            value={inputAmt} 
            onChange={setInputAmt} 
            onConfirm={() => setShowKeypad(false)} 
            onCancel={() => { setInputAmt(''); setShowKeypad(false); }}
            title="請輸入收款金額 (PAYMENT)"
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export const AuthOverlay = ({ isOpen, reason, onVerify, onCancel }: any) => {
  const [val, setVal] = useState('');
  if (!isOpen) return null;

  const handleKey = (n: any) => {
    if (n === '⌫') setVal(p => p.slice(0, -1));
    else if (n === 'C') setVal('');
    else {
      if (val.length < 4) {
        const newVal = val + n;
        setVal(newVal);
        if (newVal.length === 4) {
          setTimeout(() => { onVerify(newVal); setVal(''); }, 200);
        }
      }
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-950/95 backdrop-blur-2xl">
      <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="w-full max-w-xs text-center">
        <div className="w-20 h-20 bg-emerald-500/10 rounded-[2rem] flex items-center justify-center mx-auto mb-6">
          <ShieldCheck className="text-emerald-400" size={40} />
        </div>
        <h3 className="text-white font-black text-xl mb-1">授權驗證 (AUTH)</h3>
        <p className="text-zinc-500 text-[10px] mb-10 uppercase tracking-[0.2em] font-bold">Action Required: {reason}</p>
        
        <div className="flex justify-center gap-5 mb-12">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className={cn("w-3 h-3 rounded-full border-2 transition-all duration-300", val.length > i ? "bg-emerald-400 border-emerald-400 scale-150 shadow-[0_0_15px_rgba(52,211,153,0.5)]" : "border-zinc-800")} />
          ))}
        </div>

        <div className="grid grid-cols-3 gap-5 mb-10 px-4">
          {[1,2,3,4,5,6,7,8,9,'C',0,'⌫'].map(n => (
            <button key={String(n)} onClick={() => handleKey(n)} className="w-16 h-16 rounded-full border border-zinc-800/50 text-white text-2xl font-light hover:bg-zinc-800/50 active:scale-90 transition-all flex items-center justify-center">
              {n === '⌫' ? <X size={20}/> : n}
            </button>
          ))}
        </div>
        <button onClick={onCancel} className="text-zinc-600 font-black text-[10px] uppercase tracking-widest hover:text-zinc-400 transition-colors">取消授權驗證 (CANCEL)</button>
      </motion.div>
    </div>
  );
};

export const SavedOrdersOverlay = ({ isOpen, orders, onSelect, onClose }: any) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-slate-50">
      <header className="h-16 flex items-center justify-between px-6 bg-white border-b tracking-widest shrink-0">
        <button onClick={onClose} className="p-2 bg-slate-100 rounded-xl"><X size={20}/></button>
          <span className="font-black text-[10px] uppercase text-slate-400">掛單列表 ({orders.length})</span>
        <div className="w-10" />
      </header>
      <div className="p-6 space-y-4 overflow-y-auto pb-32">
        {orders.length === 0 ? (
          <div className="h-96 flex flex-col items-center justify-center opacity-20"><History size={48}/><p className="mt-4 font-black text-xs uppercase tracking-widest">目前沒有掛單資料</p></div>
        ) : (
          orders.map((o: any, i: number) => (
            <button key={o.id} onClick={() => onSelect(o, i)} className="w-full p-6 bg-white rounded-[2rem] border border-slate-100 shadow-sm flex items-center justify-between group active:scale-[0.98] transition-all">
              <div className="text-left">
                <div className="text-[9px] font-black opacity-30 text-slate-500 mb-2 uppercase tracking-tighter">{o.id} • {o.time}</div>
                <div className="font-black text-sm">{o.items.length} 服務與產品</div>
                <div className="text-[10px] font-bold text-slate-400 mt-1 uppercase">客數: {o.pax?.m + o.pax?.f} 人</div>
              </div>
              <div className="flex items-center gap-6">
                <span className="text-2xl font-black font-mono tracking-tighter">RM {(o.total || 0).toFixed(2)}</span>
                <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-violet-600 group-hover:text-white transition-all shadow-sm">
                   <ChevronRight size={24}/>
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
};

export const RoomAssignmentOverlay = ({ isOpen, order, rooms, staff, busyStaffIds, onConfirm, onCancel }: any) => {
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);
  const [assignments, setAssignments] = useState<any[]>([]); // Array of { itemId, staff: [{ staffId, commShare }] }

  // Initialize assignments when order changes
  React.useEffect(() => {
    if (order) {
      const initial = order.items.map((item: any) => ({
        itemId: item.id,
        name: item.name,
        qty: item.qty,
        staff: Array.from({ length: item.qty }).map(() => ({ staffId: '', name: '' }))
      }));
      setAssignments(initial);
    }
  }, [order]);

  if (!isOpen || !order) return null;
  const roomHeadcount = buildHeadcountDisplay((order.items || []).map((item: any) => ({
    qty: item.qty,
    paxM: item.paxM ?? item.male_count ?? 0,
    paxF: item.paxF ?? item.female_count ?? 0,
    type: 'service',
    isHeadcount: true
  })));

  const handleStaffChange = (itemIdx: number, slotIdx: number, staffId: string, name: string) => {
    const next = [...assignments];
    next[itemIdx].staff[slotIdx] = { ...next[itemIdx].staff[slotIdx], staffId, name };
    setAssignments(next);
  };

  const addStaffSlot = (itemIdx: number) => {
    const next = [...assignments];
    next[itemIdx].staff.push({ staffId: '', name: '', split: 50 });
    // Adjust existing splits to be even
    const count = next[itemIdx].staff.length;
    next[itemIdx].staff = next[itemIdx].staff.map((s: any) => ({ ...s, split: Math.floor(100 / count) }));
    setAssignments(next);
  };

  const removeStaffSlot = (itemIdx: number, slotIdx: number) => {
    const next = [...assignments];
    if (next[itemIdx].staff.length <= 1) return;
    next[itemIdx].staff.splice(slotIdx, 1);
    const count = next[itemIdx].staff.length;
    next[itemIdx].staff = next[itemIdx].staff.map((s: any) => ({ ...s, split: Math.floor(100 / count) }));
    setAssignments(next);
  };

  const isComplete = selectedRoom && assignments.every(a => {
    const staffSelected = a.staff.every((s: any) => s.staffId);
    if (!staffSelected) return false;
    if (a.staff.length > 1) {
      const totalSplit = a.staff.reduce((sum: number, s: any) => sum + (s.split || 0), 0);
      return totalSplit === 100;
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-[120] flex flex-col bg-slate-50 overflow-hidden">
      <header className="shrink-0 h-16 flex items-center justify-between px-6 bg-white border-b sticky top-0 z-10">
        <button onClick={onCancel} className="p-2.5 bg-slate-100 rounded-xl active:scale-90 transition-all"><X size={20}/></button>
        <span className="font-black text-[10px] uppercase tracking-[0.2em] text-slate-400">大廳分房與技師分配</span>
        <div className="w-10"></div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-8 pb-32">
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 bg-blue-50 border border-blue-100 rounded-2xl">
            <div className="text-[9px] font-black text-blue-500 uppercase tracking-widest">男 M</div>
            <div className="text-2xl font-black text-blue-700 mt-1">{roomHeadcount.totalMale}</div>
          </div>
          <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl">
            <div className="text-[9px] font-black text-rose-500 uppercase tracking-widest">女 F</div>
            <div className="text-2xl font-black text-rose-700 mt-1">{roomHeadcount.totalFemale}</div>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">目前人頭</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{roomHeadcount.totalGuests}</div>
          </div>
          <div className={cn("p-4 border rounded-2xl", roomHeadcount.status === 'matched' ? 'bg-emerald-50 border-emerald-100' : 'bg-amber-50 border-amber-100')}>
            <div className={cn("text-[9px] font-black uppercase tracking-widest", roomHeadcount.status === 'matched' ? 'text-emerald-500' : 'text-amber-500')}>匹配狀態</div>
            <div className={cn("text-sm font-black mt-2", roomHeadcount.status === 'matched' ? 'text-emerald-700' : 'text-amber-700')}>{roomHeadcount.badgeText}</div>
          </div>
        </section>

        <section>
          <h3 className="text-[10px] font-black opacity-30 uppercase tracking-[0.3em] mb-4 px-2">1. 選擇房間</h3>
          <div className="grid grid-cols-2 gap-3">
             {rooms.filter((r:any) => r.status === 'VACANT' || r.currentOrderId === order.id).map((r: any) => (
                <button 
                  key={r.id} 
                  onClick={() => setSelectedRoom(r.id)}
                  className={cn(
                    "p-6 rounded-[2.5rem] border-2 transition-all text-left relative overflow-hidden",
                    selectedRoom === r.id ? "bg-slate-900 border-slate-900 text-white shadow-xl" : "bg-white border-slate-100 text-slate-500"
                  )}
                >
                  <div className="font-black text-sm relative z-10">{r.name}</div>
                  <div className="text-[8px] font-bold opacity-40 uppercase tracking-widest relative z-10">{r.status === 'VACANT' ? '空房' : '當前房'}</div>
                  {selectedRoom === r.id && <div className="absolute top-4 right-4"><CheckCircle2 size={24} className="text-emerald-400"/></div>}
                </button>
             ))}
          </div>
        </section>

        <section>
          <h3 className="text-[10px] font-black opacity-30 uppercase tracking-[0.3em] mb-4 px-2">2. 分配技師與拆分</h3>
          <div className="space-y-4">
            {assignments.map((item, iIdx) => (
              <div key={iIdx} className="p-6 bg-white rounded-[3rem] border border-slate-100 shadow-sm space-y-5">
                <div className="flex justify-between items-center">
                  <div>
                    <div className="font-black text-sm text-slate-800">{item.name}</div>
                    <div className="text-[9px] font-bold text-slate-400 uppercase">人頭數: {item.qty}</div>
                  </div>
                  <button onClick={() => addStaffSlot(iIdx)} className="p-3 bg-violet-50 text-violet-600 rounded-xl flex items-center gap-2 font-black text-[9px] uppercase tracking-widest shadow-sm">
                    <Plus size={14}/> 多技師拆分
                  </button>
                </div>
                
                <div className="space-y-4">
                  {item.staff.map((slot: any, sIdx: number) => (
                    <div key={sIdx} className="flex gap-4 items-center bg-slate-50 p-4 rounded-3xl border border-dashed border-slate-200">
                      <div className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center font-black text-[12px] shadow-sm">#{sIdx + 1}</div>
                      <div className="flex-1 space-y-2">
                        <select 
                          value={slot.staffId} 
                          onChange={(e) => {
                            const s = staff.find((st:any) => st.id === e.target.value);
                            if(s) handleStaffChange(iIdx, sIdx, s.id, s.name);
                          }}
                          className="w-full bg-white border border-slate-100 rounded-2xl h-12 px-4 font-bold text-xs outline-none shadow-sm"
                        >
                          <option value="">-- 選擇技師 --</option>
                          {(() => {
                            const required = order.items[iIdx]?.requiredSkills || [];
                            const filtered = staff.filter((s: any) => 
                              required.length === 0 || required.every((skill: string) => (s.skills || []).includes(skill))
                            );
                            return filtered.map((s: any) => {
                              const isBusy = (busyStaffIds || []).includes(s.id);
                              return (
                                <option key={s.id} value={s.id} disabled={isBusy}>
                                  {s.name} ({s.code}) {isBusy ? "[服務中]" : ""}
                                </option>
                              );
                            });
                          })()}
                        </select>
                        {order.items[iIdx]?.requiredSkills?.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1 px-1">
                             {order.items[iIdx].requiredSkills.map((sk: string) => (
                               <span key={sk} className="text-[7px] font-black bg-violet-50 text-violet-600 px-1.5 py-0.5 rounded border border-violet-100 uppercase tracking-tighter">REQ: {sk}</span>
                             ))}
                          </div>
                        )}
                        {item.staff.length > 1 && (
                          <div className="flex items-center gap-3">
                        <span className="text-[8px] font-black opacity-40 uppercase">提成拆分</span>
                            <div className={cn(
                              "px-3 py-1 rounded-lg text-[10px] font-black font-mono shadow-sm",
                              item.staff.reduce((sum:number, s:any) => sum + (s.split || 0), 0) === 100 ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                            )}>
                              {slot.split}%
                            </div>
                            <input 
                              type="range" min="0" max="100" value={slot.split} 
                              onChange={(e) => {
                                const next = [...assignments];
                                next[iIdx].staff[sIdx].split = parseInt(e.target.value);
                                setAssignments(next);
                              }}
                              className="flex-1 accent-violet-600"
                            />
                          </div>
                        )}
                      </div>
                      {item.staff.length > 1 && (
                        <button onClick={() => removeStaffSlot(iIdx, sIdx)} className="w-10 h-10 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center">✕</button>
                      )}
                    </div>
                  ))}
                  {item.staff.length > 1 && item.staff.reduce((sum:number, s:any) => sum + (s.split || 0), 0) !== 100 && (
                    <div className="text-[9px] font-black text-rose-500 uppercase tracking-widest text-center animate-pulse">
                      警告: 提成分配總額必須等於 100% (目前: {item.staff.reduce((sum:number, s:any) => sum + (s.split || 0), 0)}%)
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <footer className="shrink-0 p-6 bg-white border-t border-slate-100 shadow-[0_-10px_30px_rgba(0,0,0,0.05)] rounded-t-[3rem]">
        <button 
          disabled={!isComplete}
          onClick={() => onConfirm(selectedRoom, assignments)}
          className={cn(
            "w-full py-6 rounded-[2rem] font-black text-sm uppercase tracking-[0.2em] transition-all shadow-2xl",
            isComplete ? "bg-slate-900 text-white shadow-slate-200" : "bg-slate-100 text-slate-300 cursor-not-allowed"
          )}
        >
          {isComplete ? "確認分配並開始" : "請完成房間與技師選擇"}
        </button>
      </footer>
    </div>
  );
};

export const StaffSelectionOverlay = ({ isOpen, staff, busyStaffIds, onSelect, onCancel }: any) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-md">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-[3rem] w-full max-w-md p-10 shadow-2xl transition-all">
        <div className="text-center mb-8">
           <span className="text-[10px] font-black opacity-30 uppercase tracking-[0.2em] mb-1 block">技師分配</span>
           <h2 className="text-xl font-black text-slate-800">選擇技師</h2>
        </div>

        <div className="grid grid-cols-2 gap-4 max-h-[50vh] overflow-y-auto mb-8 pr-2">
          {staff.map((s: any) => {
            const isBusy = (busyStaffIds || []).includes(s.id);
            return (
              <button 
                key={s.id} 
                disabled={isBusy}
                onClick={() => onSelect(s)}
                className={cn(
                  "p-5 rounded-[2rem] bg-slate-50 border flex flex-col items-center gap-3 transition-all active:scale-95 group",
                  isBusy ? "opacity-40 grayscale cursor-not-allowed border-transparent" : "border-slate-100 hover:border-violet-300"
                )}
              >
                <div className={cn(
                  "w-14 h-14 rounded-2xl bg-white shadow-sm flex items-center justify-center font-black text-xl transition-all",
                  isBusy ? "text-slate-300" : "text-violet-600 group-hover:bg-violet-600 group-hover:text-white"
                )}>
                  {s.name[0]}
                </div>
                <div className="text-center">
                   <div className="font-black text-[11px] text-slate-700">{s.name}</div>
                   <div className="text-[9px] font-bold text-slate-400 uppercase">{isBusy ? "服務中" : `編號: ${s.code}`}</div>
                </div>
              </button>
            );
          })}
        </div>

        <button onClick={onCancel} className="w-full py-5 bg-slate-100 text-slate-500 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-200">取消選擇</button>
      </motion.div>
    </div>
  );
};
