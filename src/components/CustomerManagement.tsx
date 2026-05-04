
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { motion, AnimatePresence } from 'motion/react';
import { Users, Search, Plus, Filter } from 'lucide-react';
import { cn, formatCurrency } from '../lib/utils';

export default function CustomerManagement() {
  const { state, dispatch } = useApp();
  const [search, setSearch] = useState('');
  const [quickFilter, setQuickFilter] = useState<'ALL' | 'VIP' | 'AGENT' | 'WALLET'>('ALL');

  const filteredCustomers = state.customers.filter(c => {
    const matchesSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search);
    if (!matchesSearch) return false;
    if (quickFilter === 'VIP') return c.type === 'VIP' || String(c.tier || '').toLowerCase() === 'gold';
    if (quickFilter === 'AGENT') return c.type === 'Agent';
    if (quickFilter === 'WALLET') return Number(c.balance || 0) > 0;
    return true;
  });

  const totalLiability = state.customers.reduce((sum, c) => sum + c.balance, 0);
  const vipCount = state.customers.filter(c => c.type === 'VIP' || String(c.tier || '').toLowerCase() === 'gold').length;
  const agentCount = state.customers.filter(c => c.type === 'Agent').length;
  const recentCustomerCount = state.customers.filter(c => {
    const createdAt = c.created_at ? new Date(c.created_at).getTime() : 0;
    return createdAt >= Date.now() - 30 * 24 * 60 * 60 * 1000;
  }).length;

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    phone: '',
    type: 'Member' as const,
    tier: 'Basic' as const
  });

  const handleAddCustomer = () => {
    if (!newCustomer.name || !newCustomer.phone) {
      alert('Missing required identification data.');
      return;
    }

    const customer = {
      id: Math.random().toString(36).substr(2, 9),
      ...newCustomer,
      balance: 0,
      points: 0,
      created_at: new Date().toISOString()
    } as any;

    dispatch({ type: 'UPDATE_CUSTOMERS', payload: [...state.customers, customer] });
    setIsAddModalOpen(false);
    setNewCustomer({ name: '', phone: '', type: 'Member', tier: 'Basic' });
  };

  return (
    <div className="flex-1 p-10 flex flex-col bg-[#f8fafc] overflow-hidden">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between mb-10 shrink-0"
      >
        <div className="flex items-center gap-6">
           <div className="w-16 h-16 bg-slate-900 rounded-[2rem] flex items-center justify-center text-white text-2xl shadow-xl shadow-slate-200">👥</div>
           <div>
              <h2 className="text-4xl font-black text-slate-800 tracking-tight uppercase">顧客與會員管理</h2>
              <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.3em] mt-1">Customer / VIP / Agent Workspace</p>
           </div>
        </div>
        <div className="flex items-center gap-6">
           <button 
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-4 px-10 py-5 bg-indigo-600 text-white rounded-[2rem] font-black shadow-2xl shadow-indigo-200 transition-all hover:bg-indigo-700 active:scale-95 uppercase text-xs tracking-[0.2em]"
           >
              <Plus size={22} /> 新增顧客
           </button>
        </div>
      </motion.div>

      <div className="flex-1 overflow-y-auto no-scrollbar pb-20">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
           <motion.div 
             initial={{ opacity: 0, scale: 0.9 }}
             animate={{ opacity: 1, scale: 1 }}
             className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm flex flex-col justify-between min-h-[160px]"
           >
              <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">總顧客數</p>
              <h3 className="text-5xl font-black text-slate-800 tracking-tighter">{state.customers.length}</h3>
              <div className="flex items-center gap-2 text-emerald-500 font-bold text-[10px] mt-2 uppercase tracking-widest">
                 <span>顧客檔案總量</span>
              </div>
           </motion.div>
           <motion.div 
             initial={{ opacity: 0, scale: 0.9 }}
             animate={{ opacity: 1, scale: 1 }}
             transition={{ delay: 0.1 }}
             className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm flex flex-col justify-between min-h-[160px]"
           >
              <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">錢包餘額總額</p>
              <h3 className="text-5xl font-black text-indigo-600 tracking-tighter">{formatCurrency(totalLiability)}</h3>
              <div className="flex items-center gap-2 text-slate-400 font-bold text-[10px] mt-2 uppercase tracking-widest">
                 <span>門店錢包負債</span>
              </div>
           </motion.div>
           <motion.div 
             initial={{ opacity: 0, scale: 0.9 }}
             animate={{ opacity: 1, scale: 1 }}
             transition={{ delay: 0.15 }}
             className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm flex flex-col justify-between min-h-[160px]"
           >
              <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">VIP / Gold 顧客</p>
              <h3 className="text-5xl font-black text-amber-600 tracking-tighter">{vipCount}</h3>
              <div className="flex items-center gap-2 text-slate-400 font-bold text-[10px] mt-2 uppercase tracking-widest">
                 <span>高價值顧客層</span>
              </div>
           </motion.div>
           <motion.div 
             initial={{ opacity: 0, scale: 0.9 }}
             animate={{ opacity: 1, scale: 1 }}
             transition={{ delay: 0.2 }}
             className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm flex flex-col justify-between min-h-[160px]"
           >
              <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">最近新增 / Agent</p>
              <h3 className="text-5xl font-black text-violet-600 tracking-tighter">{recentCustomerCount}</h3>
              <div className="flex items-center gap-2 text-slate-400 font-bold text-[10px] mt-2 uppercase tracking-widest">
                 <span>Agent {agentCount} 位</span>
              </div>
           </motion.div>
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-[40px] border border-slate-100 overflow-hidden shadow-sm p-10"
        >
           <div className="flex items-center gap-6 mb-10">
              <div className="flex-1 relative">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input 
                  type="text" 
                  placeholder="搜尋姓名、電話或顧客識別..." 
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full pl-14 pr-8 py-4 bg-slate-50 border-2 border-slate-50 rounded-2xl outline-none focus:border-indigo-500 transition-all font-bold shadow-inner" 
                />
              </div>
              <div className="flex items-center gap-2">
                <div className="p-4 bg-slate-100 rounded-xl text-slate-400">
                   <Filter size={24} />
                </div>
              </div>
           </div>

           <div className="flex flex-wrap gap-3 mb-8">
             {[
               { id: 'ALL', label: '全部' },
               { id: 'VIP', label: 'VIP' },
               { id: 'AGENT', label: 'Agent' },
               { id: 'WALLET', label: '有錢包餘額' }
             ].map((chip) => (
               <button
                 key={chip.id}
                 onClick={() => setQuickFilter(chip.id as any)}
                 className={cn(
                   'px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border',
                   quickFilter === chip.id
                     ? 'bg-slate-900 text-white border-slate-900'
                     : 'bg-white text-slate-500 border-slate-200'
                 )}
               >
                 {chip.label}
               </button>
             ))}
           </div>

           <div className="flex flex-col gap-5">
              <AnimatePresence mode="popLayout">
                {filteredCustomers.length === 0 ? (
                  <div className="text-center py-40 opacity-20 uppercase tracking-widest font-black">
                    目前沒有符合條件的顧客資料
                  </div>
                ) : (
                  filteredCustomers.map((c, i) => (
                    <motion.div 
                      layout
                      key={c.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ delay: 0.05 * i }}
                      className="flex items-center justify-between p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100 hover:border-indigo-400 hover:bg-white transition-all group cursor-pointer shadow-sm hover:shadow-xl"
                    >
                       <div className="flex items-center gap-8">
                          <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center text-3xl shadow-sm border border-slate-100 group-hover:scale-110 transition-transform">
                            {c.type === 'VIP' ? '💎' : c.type === 'Agent' ? '🤝' : '👤'}
                          </div>
                          <div>
                             <div className="flex items-center gap-3">
                                <h4 className="text-xl font-black text-slate-800 tracking-tight uppercase leading-none">{c.name}</h4>
                                <span className={cn(
                                  "px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border",
                                  c.tier === 'gold' ? "bg-amber-50 text-amber-600 border-amber-200" : "bg-slate-100 text-slate-500 border-slate-200"
                                )}>
                                  {c.tier} 會員
                                </span>
                                <span className={cn(
                                  "px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border",
                                  c.type === 'Agent' ? 'bg-violet-50 text-violet-600 border-violet-200' : 'bg-slate-100 text-slate-500 border-slate-200'
                                )}>
                                  {c.type === 'Agent' ? 'Agent' : c.type || 'Member'}
                                </span>
                             </div>
                             <p className="text-xs font-bold text-slate-400 mt-2 font-mono tracking-wider">{c.phone}</p>
                             <p className="text-[10px] font-bold text-slate-400 mt-2">
                               建立時間：{c.created_at ? new Date(c.created_at).toLocaleDateString() : '未記錄'}
                             </p>
                          </div>
                       </div>
                       
                       <div className="flex gap-12 items-center">
                          <div className="text-right">
                             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">會員積分</p>
                             <p className="text-lg font-black text-slate-800 tracking-tighter">{c.points.toLocaleString()} PTS</p>
                          </div>
                          <div className="text-right">
                             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">錢包餘額</p>
                             <p className="text-2xl font-black text-indigo-600 tracking-tighter">{formatCurrency(c.balance)}</p>
                          </div>
                          <div className="pl-10 border-l-2 border-slate-200">
                             <button className="px-6 py-3 bg-white border border-slate-200 rounded-xl text-slate-400 hover:text-indigo-600 hover:shadow-md transition-all font-black text-xs uppercase tracking-widest opacity-0 group-hover:opacity-100">
                                查看顧客資料
                             </button>
                          </div>
                       </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
           </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
             <motion.div 
               initial={{ opacity: 0 }} 
               animate={{ opacity: 1 }} 
               exit={{ opacity: 0 }}
               onClick={() => setIsAddModalOpen(false)}
               className="absolute inset-0 bg-slate-900/80 backdrop-blur-md" 
             />
             <motion.div 
               initial={{ scale: 0.9, opacity: 0, y: 20 }} 
               animate={{ scale: 1, opacity: 1, y: 0 }} 
               exit={{ scale: 0.9, opacity: 0, y: 20 }}
               className="relative w-full max-w-2xl bg-white rounded-[3rem] shadow-2xl p-12 overflow-hidden border border-slate-100"
             >
                <div className="flex justify-between items-center mb-10">
                   <div>
                      <h3 className="text-3xl font-black text-slate-800 uppercase tracking-tight">新增顧客資料</h3>
                      <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1">Create customer / VIP / agent record</p>
                   </div>
                   <button onClick={() => setIsAddModalOpen(false)} className="p-4 hover:bg-slate-50 border border-slate-100 rounded-3xl transition-all">
                      <Plus size={24} className="rotate-45 text-slate-400" />
                   </button>
                </div>

                <div className="space-y-8">
                   <div className="grid grid-cols-2 gap-8">
                      <div>
                         <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">顧客名稱</label>
                         <input 
                           type="text" 
                           placeholder="Full Name as per NRIC/Passport"
                           value={newCustomer.name}
                           onChange={e => setNewCustomer({...newCustomer, name: e.target.value})}
                           className="w-full bg-slate-50 border-none p-6 rounded-[2rem] font-bold text-slate-800 outline-none focus:ring-4 ring-indigo-500/10 transition-all placeholder:text-slate-300"
                         />
                      </div>
                      <div>
                         <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">手機號碼</label>
                         <input 
                           type="text" 
                           placeholder="+60..."
                           value={newCustomer.phone}
                           onChange={e => setNewCustomer({...newCustomer, phone: e.target.value})}
                           className="w-full bg-slate-50 border-none p-6 rounded-[2rem] font-bold text-slate-800 outline-none focus:ring-4 ring-indigo-500/10 transition-all placeholder:text-slate-300"
                         />
                      </div>
                   </div>

                   <div className="grid grid-cols-2 gap-8">
                      <div>
                         <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">帳號類型</label>
                         <div className="grid grid-cols-2 gap-3">
                            {['Member', 'Agent'].map(type => (
                              <button
                                key={type}
                                onClick={() => setNewCustomer({...newCustomer, type: type as any})}
                                className={cn(
                                  "py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all",
                                  newCustomer.type === type ? "bg-slate-900 text-white shadow-xl" : "bg-slate-50 text-slate-400 border border-slate-100"
                                )}
                              >
                                {type}
                              </button>
                            ))}
                         </div>
                      </div>
                      <div>
                         <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">會員層級</label>
                         <div className="grid grid-cols-3 gap-3">
                            {['Basic', 'Silver', 'Gold'].map(tier => (
                              <button
                                key={tier}
                                onClick={() => setNewCustomer({...newCustomer, tier: tier as any})}
                                className={cn(
                                  "py-4 rounded-2xl font-black text-[9px] uppercase tracking-widest transition-all",
                                  newCustomer.tier === tier ? "bg-indigo-600 text-white shadow-xl" : "bg-slate-50 text-slate-400 border border-slate-100"
                                )}
                              >
                                {tier}
                              </button>
                            ))}
                         </div>
                      </div>
                   </div>

                   <button 
                    onClick={handleAddCustomer}
                    className="w-full py-6 bg-slate-900 text-white rounded-[2.5rem] font-black text-sm uppercase tracking-[0.3em] shadow-2xl shadow-slate-200 hover:bg-black transition-all active:scale-[0.98] mt-4"
                   >
                     Initialize Account Registry
                   </button>
                </div>
             </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
