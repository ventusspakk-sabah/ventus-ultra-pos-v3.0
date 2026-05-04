
import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { TrendingUp, ShoppingBag, Users, Zap, Calendar } from 'lucide-react';
import { formatCurrency } from '../lib/utils';
import { useApp } from '../context/AppContext';

export default function Dashboard() {
  const { state } = useApp();

  const stats = useMemo(() => {
    const activeOrders = state.orders.filter(o => !o.is_void);
    const revenue = activeOrders.reduce((sum, o) => sum + o.final_amount, 0);
    const tickets = activeOrders.length;
    
    // Calculate total guests by summing item counts
    const guests = activeOrders.reduce((sum, o) => {
      const orderGuests = o.items.reduce((iSum, item) => iSum + item.male_count + item.female_count, 0);
      return sum + orderGuests;
    }, 0);
    
    const avgTicket = tickets > 0 ? revenue / tickets : 0;

    // Chart data (hourly velocity)
    const hourlyData = Array.from({ length: 8 }, (_, i) => {
      const hour = 10 + i * 2; // 10:00 to 24:00
      const hourStr = `${hour.toString().padStart(2, '0')}:00`;
      const sales = activeOrders.filter(o => {
        const h = new Date(o.created_at).getHours();
        return h >= hour && h < hour + 2;
      }).reduce((sum, o) => sum + o.final_amount, 0);
      return { name: hourStr, sales };
    });

    return { revenue, tickets, guests, avgTicket, hourlyData };
  }, [state.orders]);

  const technicianWorkload = useMemo(() => {
    return state.technicians.map(tech => {
      const activeCount = state.orders.filter(o => 
        o.status === 'in_progress' && 
        o.therapists?.some(t => t.id === tech.id)
      ).length;
      return { 
        name: tech.name, 
        percentage: tech.status === 'idle' ? 0 : (activeCount > 0 ? 100 : 70) 
      };
    }).slice(0, 4);
  }, [state.technicians, state.orders]);

  return (
    <div className="flex-1 p-10 overflow-y-auto no-scrollbar bg-[#f8fafc]">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-12 gap-6">
        <div>
          <h2 className="text-4xl font-black tracking-tight uppercase text-slate-800">EXECUTIVE OVERVIEW</h2>
          <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mt-2">Business intelligence and performance analytical metrics</p>
        </div>
        <div className="flex items-center gap-4 bg-white border border-slate-100 p-2.5 rounded-[2rem] shadow-sm">
           <button className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase transition-all tracking-widest shadow-lg shadow-indigo-100">Today</button>
           <button className="flex items-center gap-2 px-6 py-2.5 hover:bg-slate-50 text-slate-400 rounded-2xl text-[10px] font-black uppercase transition-all tracking-widest">Weekly</button>
           <button className="flex items-center gap-2 px-6 py-2.5 hover:bg-slate-50 text-slate-400 rounded-2xl text-[10px] font-black uppercase transition-all tracking-widest">Monthly</button>
           <div className="w-px h-6 bg-slate-100 mx-2" />
           <div className="p-2.5 hover:bg-slate-50 rounded-xl cursor-pointer transition-all">
              <Calendar className="text-slate-400" size={18} />
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
         {[
           { label: 'Total Revenue', value: formatCurrency(stats.revenue), icon: TrendingUp, color: 'text-indigo-600', bg: 'bg-indigo-50' },
           { label: 'Services Completed', value: `${stats.tickets} Tickets`, icon: Zap, color: 'text-amber-500', bg: 'bg-amber-50' },
           { label: 'Total Guests', value: `${stats.guests} Guests`, icon: Users, color: 'text-emerald-500', bg: 'bg-emerald-50' },
           { label: 'Average Ticket', value: formatCurrency(stats.avgTicket), icon: ShoppingBag, color: 'text-rose-500', bg: 'bg-rose-50' },
         ].map((stat, i) => (
           <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            key={i} 
            className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm relative overflow-hidden group"
           >
              <div className={`absolute top-0 right-0 w-32 h-32 ${stat.bg} rounded-full -mr-16 -mt-16 opacity-40 group-hover:scale-125 transition-all duration-700`} />
              <div className={`${stat.bg} w-16 h-16 rounded-[1.5rem] flex items-center justify-center mb-8 relative z-10 shadow-sm`}>
                 <stat.icon className={stat.color} size={28} />
              </div>
              <p className="text-slate-400 text-[11px] font-black uppercase tracking-widest mb-2">{stat.label}</p>
              <h3 className={`text-4xl font-black ${stat.color} tracking-tighter`}>{stat.value}</h3>
           </motion.div>
         ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
         <div className="lg:col-span-2 bg-white p-12 rounded-[3.5rem] border border-slate-100 shadow-sm overflow-hidden relative">
            <h3 className="text-xl font-black tracking-tight mb-10 uppercase text-slate-800">SALES VELOCITY (HOURLY)</h3>
            <div className="h-[400px] w-full">
               <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.hourlyData}>
                     <defs>
                        <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                           <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.15}/>
                           <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                        </linearGradient>
                     </defs>
                     <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                     <XAxis 
                        dataKey="name" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fontSize: 10, fontWeight: 900, fill: '#94a3b8' }}
                        dy={15}
                     />
                     <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fontSize: 10, fontWeight: 900, fill: '#94a3b8' }}
                        dx={-10}
                     />
                     <Tooltip 
                        contentStyle={{ 
                          borderRadius: '24px', 
                          border: 'none', 
                          boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)', 
                          fontWeight: 900,
                          fontSize: '12px',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}
                     />
                     <Area type="monotone" dataKey="sales" stroke="#4f46e5" strokeWidth={5} fillOpacity={1} fill="url(#colorSales)" />
                  </AreaChart>
               </ResponsiveContainer>
            </div>
         </div>

         <div className="bg-slate-900 p-12 rounded-[3.5rem] text-white flex flex-col justify-between shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-purple-500" />
            <div className="relative z-10">
               <h3 className="text-xl font-black tracking-tight mb-3 uppercase">STAFF UTILIZATION</h3>
               <p className="text-white/40 text-[11px] font-bold uppercase tracking-[0.2em] mb-12">Authorized Workload Index</p>
               
               <div className="space-y-10">
                  {technicianWorkload.map((tech, i) => (
                    <div key={i}>
                       <div className="flex justify-between text-[11px] font-black mb-4 uppercase tracking-widest">
                          <span className="opacity-60">{tech.name}</span>
                          <span className="text-indigo-400">{tech.percentage}% Efficiency</span>
                       </div>
                       <div className="h-3 bg-white/5 rounded-full overflow-hidden p-0.5 border border-white/5">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${tech.percentage}%` }}
                            transition={{ duration: 1, delay: i * 0.1 }}
                            className="h-full bg-indigo-500 rounded-full shadow-[0_0_15px_rgba(79,70,229,0.5)]" 
                          />
                       </div>
                    </div>
                  ))}
               </div>
            </div>

            <div className="pt-10 mt-10 border-t border-white/5 relative z-10">
               <button className="w-full py-5 bg-white/5 hover:bg-white text-white hover:text-slate-900 rounded-[2rem] font-black text-[11px] transition-all uppercase tracking-[0.2em] border border-white/10 hover:border-white shadow-xl">
                  Analyze Performance Full Report
               </button>
            </div>
         </div>
      </div>
    </div>
  );
}
