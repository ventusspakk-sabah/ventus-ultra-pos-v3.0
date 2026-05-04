
import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { motion, AnimatePresence } from 'motion/react';
import { Search, History, Filter, X, Printer, Trash2, Calendar, Clock, User, Receipt, RotateCcw, XCircle, AlertCircle } from 'lucide-react';
import { formatDate, formatCurrency, cn } from '../lib/utils';
import { Order } from '../types';
import SecurityPinModal from './modals/SecurityPinModal';

export default function OrderHistory() {
  const { state, dispatch } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [orderToRefund, setOrderToRefund] = useState<Order | null>(null);

  const filteredOrders = useMemo(() => {
    return state.orders.filter(order => {
      const matchesSearch = order.order_no.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          order.customer_name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = selectedStatus === 'all' || 
                           (selectedStatus === 'void' ? order.is_void : order.status === selectedStatus && !order.is_void);
      return matchesSearch && matchesStatus;
    }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [state.orders, searchTerm, selectedStatus]);

  const stats = useMemo(() => {
    const active = state.orders.filter(o => !o.is_void);
    return {
      total: active.reduce((sum, o) => sum + o.final_amount, 0),
      count: active.length,
      refunded: state.orders.filter(o => o.is_void).length
    };
  }, [state.orders]);

  const handleRefundClick = (order: Order) => {
    const orderDate = new Date(order.created_at).setHours(0,0,0,0);
    const today = new Date().setHours(0,0,0,0);
    
    if (orderDate !== today) {
      alert("SECURITY ALERT: Refunds are strictly restricted to current-day transactions only.");
      return;
    }

    setOrderToRefund(order);
    setIsPinModalOpen(true);
  };

  const executeRefund = () => {
    if (!orderToRefund) return;

    const updatedOrders = state.orders.map(o => 
      o.id === orderToRefund.id 
        ? { ...o, is_void: true, status: 'cancelled' as any, payment_status: 'refunded' as any } 
        : o
    );

    const refundVoucher = {
      id: Math.random().toString(36).substr(2, 9),
      type: 'Refund' as any,
      amount: orderToRefund.final_amount,
      timestamp: new Date().toISOString(),
      note: `Refund for Order #${orderToRefund.order_no}`,
      operator: state.user?.name || 'System',
      order_id: orderToRefund.id
    };

    dispatch({ type: 'UPDATE_ORDERS', payload: updatedOrders });
    dispatch({ type: 'ADD_VOUCHER', payload: refundVoucher });
    
    setIsPinModalOpen(false);
    setOrderToRefund(null);
    if (selectedOrder?.id === orderToRefund.id) {
      setSelectedOrder({ ...selectedOrder, is_void: true, status: 'cancelled' as any });
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#f1f5f9] overflow-hidden">
      <header className="p-10 bg-white border-b border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center shrink-0 shadow-sm z-10 gap-8">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-slate-900 rounded-[2rem] flex items-center justify-center text-white shadow-xl shadow-slate-200 text-2xl">📜</div>
          <div>
            <h2 className="text-3xl font-black text-slate-800 tracking-tight uppercase">Authorized Transaction Records</h2>
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.3em] mt-1">Enterprise Audit & Reconciliation Ledger</p>
          </div>
        </div>
        
        <div className="flex gap-6 w-full md:w-auto">
          <div className="flex-1 md:flex-none px-8 py-5 bg-emerald-50 border border-emerald-100 rounded-[2.5rem] text-right min-w-[200px] shadow-sm">
            <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-1">Session Gross Volume</p>
            <p className="text-2xl font-black text-emerald-600 tracking-tighter">{formatCurrency(stats.total)}</p>
          </div>
          <div className="flex-1 md:flex-none px-8 py-5 bg-rose-50 border border-rose-100 rounded-[2.5rem] text-right min-w-[140px] shadow-sm transition-all animate-pulse">
            <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest mb-1">Voids</p>
            <p className="text-2xl font-black text-rose-600 tracking-tighter">{stats.refunded}</p>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Orders List */}
        <div className="w-1/2 flex flex-col border-r border-slate-200 bg-white/50">
          <div className="p-8 border-b border-slate-100 space-y-6 shrink-0 bg-white">
            <div className="relative">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
              <input 
                type="text" 
                placeholder="Search by Order ID or Client Name..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full bg-slate-50 border-none p-5 pl-16 rounded-3xl font-bold text-sm outline-none focus:ring-4 ring-indigo-500/10 transition-all placeholder:text-slate-300"
              />
            </div>
            
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
              {['all', 'completed', 'assigned', 'void'].map(status => (
                <button
                  key={status}
                  onClick={() => setSelectedStatus(status)}
                  className={cn(
                    "px-6 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all",
                    selectedStatus === status 
                      ? "bg-slate-900 text-white shadow-lg shadow-slate-200" 
                      : "bg-slate-50 text-slate-400 hover:bg-slate-200"
                  )}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto no-scrollbar p-6 space-y-4">
            {filteredOrders.map((order) => (
              <motion.button
                layout
                key={order.id}
                onClick={() => setSelectedOrder(order)}
                className={cn(
                  "w-full p-6 rounded-[2.5rem] border-2 text-left transition-all relative group overflow-hidden",
                  selectedOrder?.id === order.id 
                    ? "bg-white border-slate-900 shadow-2xl scale-[1.02] z-10" 
                    : "bg-white border-transparent hover:border-slate-100 shadow-sm"
                )}
              >
                {order.is_void && (
                  <div className="absolute top-0 right-0 p-4 opacity-10 rotate-12">
                     <XCircle size={60} className="text-rose-500" />
                  </div>
                )}
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-slate-900 flex items-center justify-center text-white font-black text-xs shadow-lg">
                      #{order.order_no.slice(-3)}
                    </div>
                    <div>
                      <h4 className="font-black text-slate-800 uppercase tracking-tight truncate max-w-[150px]">{order.customer_name}</h4>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-black text-slate-900 tracking-tighter">{formatCurrency(order.final_amount)}</p>
                    <span className={cn(
                      "text-[9px] font-black uppercase tracking-[0.2em] px-2 py-0.5 rounded",
                      order.is_void ? "text-rose-500 bg-rose-50" : "text-emerald-500 bg-emerald-50"
                    )}>
                      {order.is_void ? 'VOID' : order.status}
                    </span>
                  </div>
                </div>
                
                <div className="flex gap-2 items-center">
                  {order.items.slice(0, 2).map((item, idx) => (
                    <span key={idx} className="text-[8px] font-black uppercase tracking-widest text-slate-400 bg-slate-50 px-2 py-1 rounded-lg">
                      {item.service_name.slice(0, 15)}
                    </span>
                  ))}
                  {order.items.length > 2 && (
                    <span className="text-[8px] font-black text-slate-300">+{order.items.length - 2} MORE</span>
                  )}
                </div>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Order Details */}
        <div className="flex-1 bg-slate-50 flex flex-col overflow-hidden relative">
          {selectedOrder ? (
            <AnimatePresence mode="wait">
              <motion.div 
                key={selectedOrder.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex-1 flex flex-col p-10 overflow-y-auto no-scrollbar"
              >
                <div className="bg-white rounded-[3rem] shadow-xl border border-slate-200 overflow-hidden flex flex-col">
                  {/* Digital Receipt Header */}
                  <div className="p-10 bg-slate-900 text-white relative">
                     <div className="absolute top-0 right-0 p-8 opacity-20">
                        <Receipt size={120} />
                     </div>
                     <div className="relative z-10">
                        <div className="flex justify-between items-center mb-6">
                           <span className="px-5 py-2 bg-white/10 rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] border border-white/10">Order Registry</span>
                           <span className="text-sm font-black opacity-60">ID: {selectedOrder.id}</span>
                        </div>
                        <h3 className="text-5xl font-black tracking-tighter mb-2">#{selectedOrder.order_no}</h3>
                        <div className="flex items-center gap-6 text-white/60">
                           <div className="flex items-center gap-2 text-indigo-400">
                              <Calendar size={14} />
                              <span className="text-[10px] font-black uppercase tracking-widest">{new Date(selectedOrder.created_at).toLocaleDateString()}</span>
                           </div>
                           <div className="flex items-center gap-2">
                              <Clock size={14} />
                              <span className="text-[10px] font-black uppercase tracking-widest">{new Date(selectedOrder.created_at).toLocaleTimeString()}</span>
                           </div>
                        </div>
                     </div>
                  </div>

                  <div className="p-10 space-y-10">
                    {/* Customer & Staff Info */}
                    <div className="grid grid-cols-2 gap-10">
                       <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Lead Customer</p>
                          <div className="flex items-center gap-4">
                             <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400">
                                <User size={24} />
                             </div>
                             <div>
                                <h5 className="text-xl font-black text-slate-800 uppercase tracking-tight">{selectedOrder.customer_name}</h5>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{selectedOrder.customer_phone || 'NO PHONE ATTACHED'}</p>
                             </div>
                          </div>
                       </div>
                       <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Assigned Deployment</p>
                          <div className="flex flex-wrap gap-2">
                             {selectedOrder.therapists && selectedOrder.therapists.length > 0 ? (
                               selectedOrder.therapists.map(t => (
                                 <div key={t.id} className="flex items-center gap-2 bg-indigo-50 px-4 py-2 rounded-2xl border border-indigo-100">
                                    <div className="w-2 h-2 rounded-full bg-indigo-500" />
                                    <span className="text-xs font-black text-indigo-700 uppercase">{t.name}</span>
                                 </div>
                               ))
                             ) : (
                               <div className="flex items-center gap-2 bg-slate-100 px-4 py-2 rounded-2xl text-slate-400">
                                  <AlertCircle size={14} />
                                  <span className="text-xs font-black uppercase">Unassigned Unit</span>
                               </div>
                             )}
                          </div>
                       </div>
                    </div>

                    {/* Items Table */}
                    <div className="space-y-4">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Service Enumeration</p>
                       <div className="border border-slate-100 rounded-[2.5rem] overflow-hidden">
                         {selectedOrder.items.map((item, idx) => (
                           <div key={idx} className="p-6 flex items-center justify-between border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors">
                              <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-white border-2 border-slate-100 rounded-2xl flex items-center justify-center font-black text-sm text-slate-400">
                                  {idx + 1}
                                </div>
                                <div>
                                  <h6 className="font-black text-slate-800 uppercase tracking-tight">{item.service_name}</h6>
                                  <div className="flex gap-4">
                                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                                      {item.male_count}M / {item.female_count}F
                                    </p>
                                    {item.selected_modifiers && item.selected_modifiers.length > 0 && (
                                      <div className="flex gap-2">
                                        {item.selected_modifiers.map((m, mIdx) => (
                                          <span key={mIdx} className="text-[8px] font-black text-indigo-500 uppercase tracking-widest">+ {m.name}</span>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <span className="font-black text-slate-800">{formatCurrency(item.subtotal)}</span>
                           </div>
                         ))}
                       </div>
                    </div>

                    {/* Totals */}
                    <div className="bg-slate-50 p-10 rounded-[2.5rem] space-y-4 border border-slate-200 shadow-inner">
                       <div className="flex justify-between text-sm font-black uppercase text-slate-400">
                          <span>Subtotal</span>
                          <span>{formatCurrency(selectedOrder.subtotal)}</span>
                       </div>
                       <div className="flex justify-between text-sm font-black uppercase text-slate-400">
                          <span>SST (6%)</span>
                          <span>{formatCurrency(selectedOrder.tax_amount)}</span>
                       </div>
                       {selectedOrder.discount_amount > 0 && (
                         <div className="flex justify-between text-sm font-black uppercase text-rose-500">
                            <span>Adjustment/Discount</span>
                            <span>-{formatCurrency(selectedOrder.discount_amount)}</span>
                         </div>
                       )}
                       <div className="pt-4 border-t border-slate-200 flex justify-between items-center text-slate-900">
                          <span className="text-xl font-black uppercase tracking-widest">Grand Total</span>
                          <span className="text-4xl font-black tracking-tighter">{formatCurrency(selectedOrder.final_amount)}</span>
                       </div>
                       <div className="flex justify-between text-[10px] font-black uppercase text-slate-400 border-t border-slate-200 pt-4">
                          <span>Payment Method</span>
                          <div className="flex gap-2">
                             {selectedOrder.payment_methods.map((pm, i) => (
                               <span key={i} className="bg-white px-3 py-1 rounded-lg border border-slate-200 uppercase">{pm.method}: {formatCurrency(pm.amount)}</span>
                             ))}
                          </div>
                       </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-4 pt-4">
                       <button className="flex-1 py-5 bg-white border-2 border-slate-200 text-slate-800 font-black rounded-3xl text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:border-slate-800 transition-all shadow-sm">
                          <Printer size={18} /> Print Record
                       </button>
                       {!selectedOrder.is_void && (
                         <button 
                          onClick={() => handleRefundClick(selectedOrder)}
                          className="flex-1 py-5 bg-rose-50 border-2 border-rose-100 text-rose-600 font-black rounded-3xl text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-rose-100 transition-all shadow-sm"
                         >
                            <RotateCcw size={18} /> void / refund
                         </button>
                       )}
                    </div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center opacity-20">
               <Receipt size={100} className="mb-6" />
               <p className="font-black text-xl uppercase tracking-[0.2em]">Select Record to Audit</p>
            </div>
          )}
        </div>
      </div>

      <SecurityPinModal 
        isOpen={isPinModalOpen}
        onClose={() => {
          setIsPinModalOpen(false);
          setOrderToRefund(null);
        }}
        onSuccess={executeRefund}
        title="REFUND AUTHORIZATION"
        description={`Confirming refund of ${formatCurrency(orderToRefund?.final_amount || 0)} for Order #${orderToRefund?.order_no}. This action is irreversible.`}
      />
    </div>
  );
}
