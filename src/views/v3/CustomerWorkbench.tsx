import { Crown, Search, UserRound, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { usePos } from '../../context/PosContext';
import KpiCard from '../../components/v3/KpiCard';
import WorkspacePanel from '../../components/v3/WorkspacePanel';
import { buildCustomerWorkbench } from '../../lib/v3/customerWorkbench';

export default function CustomerWorkbench() {
  const { customers, setSelectedCustomer, setView, orderHistory } = usePos() as any;
  const [search, setSearch] = useState('');
  const crm = useMemo(() => buildCustomerWorkbench({ customers, orderHistory }), [customers, orderHistory]);
  const filtered = useMemo(
    () => (customers || []).filter((customer: any) => customer.name?.includes(search) || customer.phone?.includes(search)),
    [customers, search]
  );

  return (
    <div className="space-y-6">
      <WorkspacePanel eyebrow="Customer CRM" title="會員與 CRM 工作台" subtitle="專業 POS 不是只有會員列表，而是快速選客、錢包、消費價值與回流入口。">
        <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-4 gap-4">
          <KpiCard label="會員總數" value={String(crm.totalCustomers)} icon={<UserRound size={18} />} />
          <KpiCard label="VIP / Gold" value={String(crm.vipCustomers)} icon={<Crown size={18} />} tone="warning" />
          <KpiCard label="30 天新增" value={String(crm.recentCustomers)} icon={<Search size={18} />} tone="accent" />
          <KpiCard label="錢包總額" value={`RM ${crm.walletTotal.toFixed(2)}`} icon={<Wallet size={18} />} tone="success" />
        </div>
      </WorkspacePanel>

      <div className="grid grid-cols-1 xl:grid-cols-[1.05fr_0.95fr] gap-6">
        <WorkspacePanel eyebrow="Customer Search" title="快速選客" subtitle="這裡保留一鍵回到 POS 的核心路徑。">
          <div className="relative mb-4">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="搜尋會員電話或姓名"
              className="w-full rounded-[1.6rem] border border-slate-800 bg-[#0d1526] pl-12 pr-4 py-4 text-slate-100 outline-none"
            />
          </div>
          <div className="space-y-3 max-h-[35rem] overflow-y-auto pr-1 custom-scrollbar">
            {filtered.slice(0, 20).map((customer: any) => (
              <button
                key={customer.id}
                onClick={() => {
                  setSelectedCustomer(customer);
                  setView('POS');
                }}
                className="w-full rounded-[1.6rem] border border-slate-800 bg-[#0d1526] p-4 text-left hover:border-cyan-400/30 transition-all"
              >
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-base font-black text-slate-100">{customer.name}</div>
                    <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-500 mt-1">{customer.phone}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-black text-cyan-200">RM {Number(customer.balance || 0).toFixed(2)}</div>
                    <div className="text-[10px] text-slate-500 mt-1">{customer.type || customer.level || 'Regular'}</div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </WorkspacePanel>

        <WorkspacePanel eyebrow="Top Customers" title="高價值會員" subtitle="按消費額排序，支援店長與前台快速識別重點客戶。">
          <div className="space-y-3">
            {crm.topCustomers.map((customer: any) => (
              <div key={customer.id} className="rounded-[1.6rem] border border-slate-800 bg-[#0d1526] p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-base font-black text-slate-100">{customer.name}</div>
                  <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-500 mt-1">{customer.type || customer.level || 'Regular'}</div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-black text-cyan-200">RM {Number(customer.spend || 0).toFixed(2)}</div>
                  <div className="text-[10px] text-slate-500 mt-1">Wallet RM {Number(customer.balance || 0).toFixed(2)}</div>
                </div>
              </div>
            ))}
          </div>
        </WorkspacePanel>
      </div>
    </div>
  );
}
