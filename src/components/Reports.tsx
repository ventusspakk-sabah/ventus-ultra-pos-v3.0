
import React, { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { motion } from 'motion/react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, AreaChart, Area } from 'recharts';
import { Download, Calendar, Filter, TrendingUp, TrendingDown, DollarSign, Users, Award, Receipt } from 'lucide-react';
import { formatCurrency, cn } from '../lib/utils';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function Reports() {
  const { state } = useApp();

  const activeOrders = useMemo(() => state.orders.filter(o => !o.is_void), [state.orders]);

  const salesByCategory = useMemo(() => {
    const categories: Record<string, number> = {};
    activeOrders.forEach(order => {
      order.items.forEach(item => {
        const cat = item.category || 'Uncategorized';
        categories[cat] = (categories[cat] || 0) + item.subtotal;
      });
    });
    return Object.entries(categories).map(([name, value]) => ({ name, value }));
  }, [activeOrders]);

  const salesByPaymentMethod = useMemo(() => {
    const methods: Record<string, number> = {};
    activeOrders.forEach(order => {
      order.payment_methods.forEach(pm => {
        methods[pm.method] = (methods[pm.method] || 0) + pm.amount;
      });
    });
    return Object.entries(methods).map(([name, value]) => ({ name, value }));
  }, [activeOrders]);

  const hourlySales = useMemo(() => {
     // Last 30 days or current session
     const hours = Array.from({ length: 12 }, (_, i) => {
        const hour = i * 2 + 8;
        const hourStr = `${hour}:00`;
        const sales = activeOrders.filter(o => {
           const h = new Date(o.created_at).getHours();
           return h >= hour && h < hour + 2;
        }).reduce((sum, o) => sum + o.final_amount, 0);
        return { name: hourStr, sales };
     });
     return hours;
  }, [activeOrders]);

  const topTherapists = useMemo(() => {
     const counts: Record<string, number> = {};
     activeOrders.forEach(order => {
        order.therapists.forEach(t => {
           counts[t.name] = (counts[t.name] || 0) + 1;
        });
     });
     return Object.entries(counts)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);
  }, [activeOrders]);

  const metrics = useMemo(() => {
     const totalRevenue = activeOrders.reduce((sum, o) => sum + o.final_amount, 0);
     const totalTax = activeOrders.reduce((sum, o) => sum + o.tax_amount, 0);
     const totalGuests = activeOrders.reduce((sum, o) => {
        const g = o.items.reduce((iSum, item) => iSum + item.male_count + item.female_count, 0);
        return sum + g;
     }, 0);
     const avgTicket = activeOrders.length > 0 ? totalRevenue / activeOrders.length : 0;

     return { totalRevenue, totalTax, totalGuests, avgTicket };
  }, [activeOrders]);

  return (
    <div className="flex-1 p-10 flex flex-col bg-[#F1F5F9] overflow-hidden">
      <header className="flex justify-between items-center mb-10 shrink-0">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-slate-900 rounded-[2rem] flex items-center justify-center text-white text-2xl shadow-xl shadow-slate-200">📊</div>
          <div>
            <h2 className="text-4xl font-black text-slate-800 tracking-tight uppercase">Analytical Performance</h2>
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.3em] mt-1">Cross-session KPI & Financial intelligence</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <button className="flex items-center gap-2 px-6 py-3 bg-white border border-slate-200 rounded-2xl font-black text-xs text-slate-600 hover:bg-slate-50 transition-all shadow-sm uppercase tracking-widest">
            <Calendar size={16} /> Date Range
          </button>
          <button className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black text-xs hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 uppercase tracking-widest">
            <Download size={16} /> Export PDF
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto no-scrollbar pb-20 space-y-10">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
           {[
             { label: 'Gross Revenue', value: formatCurrency(metrics.totalRevenue), icon: <DollarSign />, trend: '+12.4%', up: true },
             { label: 'Guest Throughput', value: metrics.totalGuests, icon: <Users />, trend: '+5.2%', up: true },
             { label: 'Avg Ticket Value', value: formatCurrency(metrics.avgTicket), icon: <TrendingUp />, trend: '-2.1%', up: false },
             { label: 'Tax Collected', value: formatCurrency(metrics.totalTax), icon: <Receipt />, trend: '+8.0%', up: true },
           ].map((kpi, i) => (
             <motion.div 
               key={i}
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ delay: i * 0.1 }}
               className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col justify-between"
             >
                <div className="flex justify-between items-start mb-4">
                   <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400">{kpi.icon}</div>
                   <div className={cn(
                     "flex items-center gap-1 text-[10px] font-black px-2 py-1 rounded-lg",
                     kpi.up ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                   )}>
                      {kpi.up ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                      {kpi.trend}
                   </div>
                </div>
                <div>
                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{kpi.label}</p>
                   <h3 className="text-3xl font-black text-slate-800 tracking-tighter">{kpi.value}</h3>
                </div>
             </motion.div>
           ))}
        </div>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
           <div className="lg:col-span-2 bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
              <div className="flex justify-between items-center mb-8">
                 <h4 className="text-xl font-black text-slate-800 uppercase tracking-tight">Revenue Velocity (Hourly)</h4>
                 <div className="flex gap-2">
                    <div className="w-3 h-3 bg-indigo-500 rounded-full" />
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">RM Sales</span>
                 </div>
              </div>
              <div className="h-[300px] w-full">
                 <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={hourlySales}>
                       <defs>
                          <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                             <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
                             <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                          </linearGradient>
                       </defs>
                       <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 900}} />
                       <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 900}} />
                       <Tooltip 
                        contentStyle={{ borderRadius: '1.5rem', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', fontWeight: 900 }}
                       />
                       <Area type="monotone" dataKey="sales" stroke="#6366f1" strokeWidth={4} fillOpacity={1} fill="url(#colorSales)" />
                    </AreaChart>
                 </ResponsiveContainer>
              </div>
           </div>

           <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm flex flex-col">
              <h4 className="text-xl font-black text-slate-800 uppercase tracking-tight mb-8">Top Deployments</h4>
              <div className="space-y-6 flex-1">
                 {topTherapists.map((staff, i) => (
                   <div key={i} className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                         <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 font-black text-xs">
                            {i + 1}
                         </div>
                         <div>
                            <p className="text-sm font-black text-slate-800 uppercase leading-none">{staff.name}</p>
                            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-1">Lead Therapist</p>
                         </div>
                      </div>
                      <div className="text-right">
                         <p className="text-lg font-black text-indigo-600 tracking-tighter">{staff.count}</p>
                         <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Sessions</p>
                      </div>
                   </div>
                 ))}
                 {topTherapists.length === 0 && (
                   <div className="flex-1 flex items-center justify-center text-slate-300 font-black uppercase tracking-widest text-xs opacity-50">
                      No staffing data yet
                   </div>
                 )}
              </div>
           </div>
        </div>

        {/* Charts Row 2 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
           <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
              <h4 className="text-xl font-black text-slate-800 uppercase tracking-tight mb-10">Revenue by Category</h4>
              <div className="h-[300px] w-full">
                 <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                       <Pie
                        data={salesByCategory}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={5}
                        dataKey="value"
                       >
                          {salesByCategory.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="none" />
                          ))}
                       </Pie>
                       <Tooltip />
                    </PieChart>
                 </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-4 mt-8">
                 {salesByCategory.map((cat, i) => (
                   <div key={i} className="flex items-center gap-3">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest truncate">{cat.name}</span>
                   </div>
                 ))}
              </div>
           </div>

           <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
              <h4 className="text-xl font-black text-slate-800 uppercase tracking-tight mb-10">Market Share (Payment Units)</h4>
              <div className="space-y-6">
                 {salesByPaymentMethod.sort((a, b) => b.value - a.value).map((method, i) => {
                   const percentage = (method.value / metrics.totalRevenue) * 100;
                   return (
                     <div key={i} className="space-y-2">
                        <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest">
                           <span className="text-slate-800">{method.name}</span>
                           <span className="text-slate-400">{formatCurrency(method.value)} ({percentage.toFixed(1)}%)</span>
                        </div>
                        <div className="h-3 bg-slate-50 rounded-full overflow-hidden">
                           <motion.div 
                             initial={{ width: 0 }}
                             animate={{ width: `${percentage}%` }}
                             className="h-full bg-slate-900 rounded-full"
                           />
                        </div>
                     </div>
                   );
                 })}
                 {salesByPaymentMethod.length === 0 && (
                    <div className="flex-1 flex items-center justify-center text-slate-300 font-black uppercase tracking-widest text-xs opacity-50 py-20">
                      No payment data records
                    </div>
                 )}
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
