import React from 'react';
import { motion } from 'motion/react';
import { 
  ShoppingCart, Bed, Receipt, TrendingUp, DollarSign, 
  Users, Coffee, Calendar, Globe, Settings
} from 'lucide-react';
import { cn } from '../lib/utils';

interface OverviewGridProps {
  onSelect: (moduleId: string) => void;
}

const OverviewGrid = ({ onSelect }: OverviewGridProps) => {
  const modules = [
    { id: 'pos', name: 'POINT OF SALE', icon: <ShoppingCart />, color: 'emerald' },
    { id: 'rooms', name: 'ROOM STATUS', icon: <Bed />, color: 'emerald' },
    { id: 'orders', name: 'ORDER HISTORY', icon: <Receipt />, color: 'emerald' },
    { id: 'commission', name: 'COMMISSION', icon: <TrendingUp />, color: 'emerald' },
    { id: 'cashflow', name: 'CASH FLOW', icon: <DollarSign />, color: 'emerald' },
    { id: 'customers', name: 'CUSTOMER DB', icon: <Users />, color: 'emerald' },
    { id: 'items', name: 'SERVICE MENU', icon: <Coffee />, color: 'emerald' },
    { id: 'appointments', name: 'APPOINTMENT', icon: <Calendar />, color: 'emerald' },
    { id: 'online', name: 'ONLINE BOOK', icon: <Globe />, color: 'emerald' },
    { id: 'settings', name: 'SYSTEM SET', icon: <Settings />, color: 'emerald' },
  ];

  return (
    <div className="p-10 max-w-6xl mx-auto">
      <div className="mb-12">
        <h1 className="text-4xl font-black text-white italic tracking-tighter uppercase">Command Center</h1>
        <p className="text-slate-500 font-bold text-xs mt-2 tracking-[0.3em] uppercase">Select target module for workstation activation</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {modules.map((module, idx) => (
          <motion.button
            key={module.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            whileHover={{ scale: 1.05, translateY: -5 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onSelect(module.id)}
            className="group relative aspect-square bg-slate-900/40 border border-white/5 rounded-3xl p-6 flex flex-col items-center justify-center gap-4 hover:border-emerald-500/40 hover:bg-emerald-500/5 transition-all text-center overflow-hidden"
          >
            <div className="text-emerald-500 group-hover:text-emerald-400 transition-colors drop-shadow-[0_0_10px_rgba(16,185,129,0.3)]">
              {React.cloneElement(module.icon as React.ReactElement, { size: 32, strokeWidth: 1.5 })}
            </div>
            
            <div className="space-y-1">
              <h3 className="text-[10px] font-black text-slate-300 uppercase tracking-widest leading-tight group-hover:text-white transition-colors">{module.name}</h3>
              <p className="text-[8px] font-bold text-slate-600 uppercase tracking-tighter transition-opacity opacity-0 group-hover:opacity-100 italic">Access Verified</p>
            </div>

            {/* Matrix Decorative Grid */}
            <div className="absolute inset-0 bg-[radial-gradient(rgba(16,185,129,0.05)_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none" />
            
            {/* Hover Glow */}
            <div className="absolute -bottom-10 -right-10 w-24 h-24 bg-emerald-500/10 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
          </motion.button>
        ))}
      </div>
    </div>
  );
};

export default OverviewGrid;
