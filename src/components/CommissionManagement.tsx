
import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { motion, AnimatePresence } from 'motion/react';
import { Landmark, TrendingUp, AlertCircle, Receipt, PlusCircle, Scale } from 'lucide-react';
import { formatCurrency } from '../lib/utils';
import SecurityPinModal from './modals/SecurityPinModal';

type Tab = 'staff' | 'agent' | 'audit' | 'payout';

export default function CommissionManagement() {
  const { state, dispatch } = useApp();
  const [activeTab, setActiveTab] = useState<Tab>('staff');
  const [filterMode, setFilterMode] = useState<'today' | 'month' | 'all'>('today');

  const stats = useMemo(() => {
    const todayStr = new Date().toLocaleDateString();
    let staffToday = 0;
    let agentToday = 0;
    
    state.orders.forEach(o => {
      if (new Date(o.created_at).toLocaleDateString() === todayStr && !o.is_void) {
        o.therapists?.forEach(t => staffToday += t.assignedComm);
        // Simplified agent logic for now
      }
    });

    const pendingAudit = state.recoveries.filter(r => r.status === 'pending_review');
    const auditAmount = pendingAudit.reduce((sum, r) => sum + r.amount, 0);

    return { staffToday, agentToday, auditCount: pendingAudit.length, auditAmount };
  }, [state.orders, state.recoveries]);

  const renderTabHeader = (id: Tab, icon: string, label: string, badge?: number | string) => {
    const isActive = activeTab === id;
    const colors = {
      staff: 'blue',
      agent: 'emerald',
      audit: 'rose',
      payout: 'purple'
    };
    const c = colors[id];
    
    return (
      <button 
        onClick={() => setActiveTab(id)}
        className={`pb-4 px-2 font-black text-xs uppercase tracking-widest border-b-[4px] transition-all whitespace-nowrap flex items-center gap-2 ${
          isActive 
            ? `border-${c}-600 text-${c}-600` 
            : 'border-transparent text-slate-400 hover:text-slate-600'
        }`}
      >
        <span>{icon}</span> {label}
        {badge !== undefined && (
          <span className={`px-2 py-0.5 rounded-full text-[10px] text-white bg-${c}-500 shadow-sm`}>
            {badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="flex-1 flex flex-col bg-[#f8fafc] overflow-hidden">
      <header className="p-8 bg-white border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center shrink-0 shadow-sm z-10 gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg text-2xl">💰</div>
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Payroll & Commission Center</h2>
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em] mt-1">Authorized wage distribution and audit reconciliation</p>
          </div>
        </div>
        
        <div className="flex flex-wrap gap-4 w-full md:w-auto">
          <div className="flex-1 md:flex-none bg-blue-50 border border-blue-100 px-6 py-4 rounded-[24px] text-right min-w-[160px] shadow-sm">
            <p className="text-[9px] font-black text-blue-500 uppercase tracking-widest mb-1">Today's Staff Commission</p>
            <p className="text-2xl font-black text-blue-600 tracking-tighter">{formatCurrency(stats.staffToday)}</p>
          </div>
          <div className={`flex-1 md:flex-none px-6 py-4 rounded-[24px] text-right min-w-[160px] shadow-sm transition-all border-2 ${
            stats.auditCount > 0 ? 'bg-rose-50 border-rose-200 animate-pulse' : 'bg-slate-50 border-slate-100'
          }`}>
            <p className={`text-[9px] font-black uppercase tracking-widest mb-1 ${stats.auditCount > 0 ? 'text-rose-500' : 'text-slate-400'}`}>
              Pending Audit POOL
            </p>
            <p className={`text-2xl font-black tracking-tighter ${stats.auditCount > 0 ? 'text-rose-600' : 'text-slate-500'}`}>
              {formatCurrency(stats.auditAmount)}
            </p>
          </div>
        </div>
      </header>

      <div className="px-8 pt-6 bg-white shrink-0 flex gap-10 overflow-x-auto hide-scrollbar border-b border-slate-200">
        {renderTabHeader('staff', '💆', 'Technician Stream')}
        {renderTabHeader('agent', '🤝', 'Guide/Agent Flow')}
        {renderTabHeader('audit', '⚠️', 'Audit Pool', stats.auditCount)}
        {renderTabHeader('payout', '🧾', 'Payroll Distribution')}
        
        <div className="flex-1" />
        
        <div className="mb-4">
          <select 
            value={filterMode}
            onChange={(e) => setFilterMode(e.target.value as any)}
            className="bg-slate-50 border-2 border-slate-100 rounded-xl px-5 py-2.5 text-[10px] font-black text-slate-700 outline-none focus:border-indigo-500 shadow-sm cursor-pointer transition-all uppercase tracking-widest"
          >
            <option value="today">📅 Today</option>
            <option value="month">📆 This Month</option>
            <option value="all">📁 All Time</option>
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-10 bg-slate-50 no-scrollbar">
        <motion.div 
          layout
          className="bg-white border border-slate-200 rounded-[40px] shadow-sm overflow-hidden min-h-[500px]"
        >
          {activeTab === 'staff' && <StaffCommissionTable mode={filterMode} />}
          {activeTab === 'agent' && <AgentFlowTable />}
          {activeTab === 'audit' && <AuditPoolTable />}
          {activeTab === 'payout' && <PayoutTable />}
        </motion.div>
      </div>
    </div>
  );
}

function AgentFlowTable() {
  const { state, dispatch } = useApp();
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<any>(null);

  const handleWithdrawalClick = (agent: any) => {
    setSelectedAgent(agent);
    setIsPinModalOpen(true);
  };

  const executeWithdrawal = () => {
    if (!selectedAgent) return;

    // 1. Create a Payout voucher
    const voucher = {
      id: Math.random().toString(36).substr(2, 9),
      type: 'Withdrawal' as any,
      amount: selectedAgent.pending_commission || 0,
      timestamp: new Date().toISOString(),
      note: `Agent Withdrawal: ${selectedAgent.name}`,
      operator: state.user?.name || 'Manager',
      customer_id: selectedAgent.id
    };

    // 2. Update Agent Balance (pending_commission -> 0, or deduct)
    const updatedCustomers = state.customers.map(c => 
      c.id === selectedAgent.id ? { ...c, pending_commission: 0, balance: (c.balance || 0) + (c.pending_commission || 0) } : c
    );

    dispatch({ type: 'UPDATE_CUSTOMERS', payload: updatedCustomers });
    dispatch({ type: 'ADD_VOUCHER', payload: voucher });
    
    setIsPinModalOpen(false);
    setSelectedAgent(null);
  };

  const agents = useMemo(() => state.customers.filter(c => c.type === 'Agent' || (c as any).is_agent), [state.customers]);

  return (
    <div className="overflow-x-auto w-full">
      <table className="w-full text-left">
        <thead className="bg-emerald-50 border-b border-emerald-100 font-black text-[10px] uppercase tracking-[0.2em] text-emerald-600">
          <tr>
            <th className="p-6 pl-10">Commission Agent</th>
            <th className="p-6">Lead Source</th>
            <th className="p-6">Performance</th>
            <th className="p-6">Pending Commission</th>
            <th className="p-6 text-right pr-10">Wallet Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50 font-bold text-sm text-slate-600">
          {agents.length === 0 ? (
             <tr>
               <td colSpan={5} className="py-40 text-center opacity-30 uppercase tracking-widest font-black">
                 No registered agents found in system
               </td>
             </tr>
          ) : agents.map(agent => (
            <tr key={agent.id}>
              <td className="p-6 pl-10">
                <div className="flex items-center gap-3">
                   <div className="w-10 h-10 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-600 font-black">
                     {agent.name.charAt(0)}
                   </div>
                   <div>
                      <p className="font-black text-slate-800 uppercase tracking-tight">{agent.name}</p>
                      <p className="text-[9px] text-slate-400 uppercase font-black">Agent Tier: {agent.tier}</p>
                   </div>
                </div>
              </td>
              <td className="p-6">
                 <span className="text-[10px] font-black bg-emerald-50 text-emerald-600 px-3 py-1 rounded-lg">Hotel Referral</span>
              </td>
              <td className="p-6 text-xs text-slate-400 font-bold">12 Leads (Monthly)</td>
              <td className="p-6">
                 <span className="font-black text-emerald-600">{formatCurrency(agent.pending_commission || 0)}</span>
              </td>
              <td className="p-6 text-right pr-10">
                 <button 
                  disabled={(agent.pending_commission || 0) <= 0}
                  onClick={() => handleWithdrawalClick(agent)}
                  className="px-6 py-3 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase shadow-lg hover:bg-black transition-all disabled:opacity-20 active:scale-95"
                 >
                   Payout
                 </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <SecurityPinModal 
        isOpen={isPinModalOpen}
        onClose={() => setIsPinModalOpen(false)}
        onSuccess={executeWithdrawal}
        title="AGENT WITHDRAWAL AUTHORIZATION"
        description={`Authorizing withdrawal of ${formatCurrency(selectedAgent?.pending_commission || 0)} for Agent ${selectedAgent?.name}.`}
      />
    </div>
  );
}

function PayoutTable() {
  const { state } = useApp();
  const payouts = useMemo(() => state.vouchers.filter(v => v.type === 'Withdrawal' || v.type === 'Payout' || v.type === 'Refund'), [state.vouchers]);

  return (
    <div className="overflow-x-auto w-full">
      <table className="w-full text-left">
        <thead className="bg-purple-50 border-b border-purple-100 font-black text-[10px] uppercase tracking-[0.2em] text-purple-600">
          <tr>
            <th className="p-6 pl-10">Voucher ID</th>
            <th className="p-6">Type</th>
            <th className="p-6">Recipient/Note</th>
            <th className="p-6">Authorizer</th>
            <th className="p-6 text-right pr-10">Net Cleared</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50 font-bold text-sm text-slate-600">
          {payouts.length === 0 ? (
             <tr>
               <td colSpan={5} className="py-40 text-center opacity-30 uppercase tracking-widest font-black">
                  Awaiting first payout clearance of the session
               </td>
             </tr>
          ) : payouts.map(v => (
            <tr key={v.id}>
              <td className="p-6 pl-10 font-black text-purple-600">#{v.id.slice(-6).toUpperCase()}</td>
              <td className="p-6">
                <span className="text-[10px] font-black bg-purple-50 text-purple-600 px-3 py-1 rounded-lg uppercase tracking-widest">{v.type}</span>
              </td>
              <td className="p-6">
                <p className="font-black text-slate-800 uppercase text-xs">{v.note}</p>
                <p className="text-[9px] text-slate-400 font-bold">{new Date(v.timestamp).toLocaleString()}</p>
              </td>
              <td className="p-6 font-black text-slate-500 text-xs uppercase">{v.operator}</td>
              <td className="p-6 text-right pr-10">
                <span className="font-black text-slate-900 text-lg">{formatCurrency(v.amount)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const showToast = (msg: string, type: string) => {
  // Simplified toast
  console.log(`[${type}] ${msg}`);
};

function StaffCommissionTable({ mode }: { mode: string }) {
  const { state } = useApp();
  
  const records = useMemo(() => {
    const todayStr = new Date().toLocaleDateString();
    const rows: { techName: string; orderNo: string; time: string; amount: number; status: string }[] = [];
    
    state.orders.forEach(o => {
      const orderDate = new Date(o.created_at).toLocaleDateString();
      if (mode === 'today' && orderDate !== todayStr) return;
      if (o.is_void) return;
      
      o.therapists?.forEach(t => {
        rows.push({
          techName: t.name,
          orderNo: o.order_no,
          time: new Date(o.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          amount: t.assignedComm,
          status: o.status === 'completed' ? 'ready' : 'pending'
        });
      });
    });
    
    return rows;
  }, [state.orders, mode]);

  return (
    <div className="overflow-x-auto w-full">
      <table className="w-full text-left">
        <thead className="bg-slate-50 border-b border-slate-100 font-black text-[10px] uppercase tracking-[0.2em] text-slate-400">
          <tr>
            <th className="p-6 pl-10">Technician</th>
            <th className="p-6">Transaction Source</th>
            <th className="p-6">Time</th>
            <th className="p-6">Amount</th>
            <th className="p-6">Status</th>
            <th className="p-6 text-right pr-10">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50 font-bold text-sm text-slate-600">
          {records.length === 0 ? (
            <tr>
              <td colSpan={6} className="py-40 text-center opacity-30 uppercase tracking-widest font-black">
                No commission records for this period
              </td>
            </tr>
          ) : records.map((r, i) => (
            <tr key={i} className="hover:bg-slate-50/50 transition-colors">
              <td className="p-6 pl-10">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-xs font-black text-blue-600 uppercase">
                    {r.techName.charAt(0)}
                  </div>
                  <span className="font-black text-slate-800">{r.techName}</span>
                </div>
              </td>
              <td className="p-6">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 bg-slate-100 px-3 py-1 rounded-lg">Order #{r.orderNo}</span>
              </td>
              <td className="p-6 text-xs text-slate-400 font-bold">{r.time}</td>
              <td className="p-6">
                <span className="font-black text-blue-600">{formatCurrency(r.amount)}</span>
              </td>
              <td className="p-6">
                <div className={`flex items-center gap-2 text-[10px] font-black uppercase tracking-widest ${r.status === 'ready' ? 'text-emerald-500' : 'text-amber-500'}`}>
                  <div className={`w-1.5 h-1.5 rounded-full ${r.status === 'ready' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                  {r.status}
                </div>
              </td>
              <td className="p-6 text-right pr-10">
                <button className="text-[10px] font-black text-indigo-600 uppercase hover:underline">View History</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AuditPoolTable() {
  const { state, dispatch } = useApp();

  const handleResolve = (id: string, decision: 'approved' | 'rejected') => {
    const updatedRecoveries = state.recoveries.map(r => 
      r.id === id ? { ...r, status: decision === 'approved' ? 'resolved' : 'void' } : r
    );
    dispatch({ type: 'UPDATE_RECOVERIES', payload: updatedRecoveries });
  };

  return (
    <div className="overflow-x-auto w-full">
       <table className="w-full text-left">
        <thead className="bg-rose-50 border-b border-rose-100 font-black text-[10px] uppercase tracking-[0.2em] text-rose-400">
          <tr>
            <th className="p-6 pl-10">Staff Under Audit</th>
            <th className="p-6">Linked Order</th>
            <th className="p-6">Incident Date</th>
            <th className="p-6">Frozen Amount</th>
            <th className="p-6">Current Status</th>
            <th className="p-6 text-right pr-10">Security Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50 font-bold text-sm text-slate-600">
           {state.recoveries.filter(r => r.status === 'pending_review').length === 0 ? (
             <tr>
               <td colSpan={6} className="py-40 text-center opacity-30 uppercase tracking-widest font-black">
                 Perfect reconciliation: Audit pool is empty
               </td>
             </tr>
           ) : state.recoveries.filter(r => r.status === 'pending_review').map((r) => (
             <tr key={r.id}>
               <td className="p-6 pl-10">
                 <div className="flex items-center gap-3 text-rose-600">
                   <AlertCircle size={16} />
                   <span className="font-black">STAFF ID: {r.staff_id}</span>
                 </div>
               </td>
               <td className="p-6">
                 <span className="text-[10px] font-black bg-rose-50 text-rose-500 px-3 py-1 rounded-lg border border-rose-100">ORDER RECOVERY</span>
               </td>
               <td className="p-6 text-xs text-slate-400 font-bold">{new Date().toLocaleDateString()}</td>
               <td className="p-6">
                 <span className="font-black text-rose-600">{formatCurrency(r.amount)}</span>
               </td>
               <td className="p-6">
                  <div className="flex items-center gap-2 text-[10px] font-black uppercase text-rose-400">
                    <div className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                    LOCKED
                  </div>
               </td>
               <td className="p-6 text-right pr-10 flex justify-end gap-3">
                  <button 
                    onClick={() => handleResolve(r.id, 'rejected')}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-900 hover:text-white rounded-xl text-[10px] font-black uppercase transition-all"
                  >
                    Void Recovery
                  </button>
                  <button 
                    onClick={() => handleResolve(r.id, 'approved')}
                    className="px-4 py-2 bg-rose-600 text-white rounded-xl text-[10px] font-black uppercase shadow-lg shadow-rose-100 hover:bg-rose-700 transition-all"
                  >
                    Approve Payout
                  </button>
               </td>
             </tr>
           ))}
        </tbody>
      </table>
    </div>
  );
}
