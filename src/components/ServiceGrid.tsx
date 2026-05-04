
import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Service } from '../types';
import { Search, Grid, List, Zap, Loader2 } from 'lucide-react';
import { cn, formatCurrency } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

const ServiceSkeleton = ({ viewMode }: { viewMode: 'grid' | 'list' }) => (
  <div className={cn(
    "bg-white border border-slate-100 rounded-2xl animate-pulse",
    viewMode === 'grid' ? "flex flex-col p-5 h-[260px]" : "flex items-center justify-between p-4 h-24"
  )}>
    {viewMode === 'grid' && <div className="w-full h-32 bg-slate-100 rounded-xl mb-4" />}
    <div className="flex-1 space-y-3">
      <div className="w-12 h-2 bg-slate-100 rounded" />
      <div className="w-3/4 h-4 bg-slate-100 rounded" />
      <div className="flex gap-2">
        <div className="w-10 h-3 bg-slate-100 rounded-lg" />
        <div className="w-6 h-3 bg-slate-100 rounded-lg" />
      </div>
    </div>
    <div className={cn("bg-slate-100 rounded-lg", viewMode === 'grid' ? "w-24 h-8 mt-4" : "w-16 h-6 ml-4")} />
  </div>
);

export default function ServiceGrid({ onSelect }: { onSelect: (service: Service) => void }) {
  const { state } = useApp();
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isFiltering, setIsFiltering] = useState(false);

  // Simulate a brief loading state when filtering for better UX "feeling"
  useEffect(() => {
    if (search || activeCategory !== 'All') {
      setIsFiltering(true);
      const timer = setTimeout(() => setIsFiltering(false), 300);
      return () => clearTimeout(timer);
    }
  }, [search, activeCategory]);

  const categories = useMemo(() => {
    const cats = ['All', ...new Set(state.services.map(s => s.category))];
    return cats;
  }, [state.services]);

  const filteredServices = useMemo(() => {
    return state.services.filter(s => {
      const matchSearch = s.name.toLowerCase().includes(search.toLowerCase());
      const matchCat = activeCategory === 'All' || s.category === activeCategory;
      return matchSearch && matchCat && s.is_active;
    });
  }, [state.services, search, activeCategory]);

  const isLoading = state.loading || (state.services.length === 0 && !state.error) || isFiltering;

  return (
    <div className="flex flex-col h-full space-y-4">
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Search service name, description..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-slate-50 border-slate-100 border-2 rounded-xl pl-12 pr-4 py-3 text-sm focus:border-indigo-500 transition-all outline-none font-bold"
            />
            {isFiltering && (
              <div className="absolute right-4 top-1/2 -translate-y-1/2">
                <Loader2 size={16} className="text-indigo-600 animate-spin" />
              </div>
            )}
          </div>
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setViewMode('grid')}
              className={cn("p-2 rounded-lg transition-all", viewMode === 'grid' ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500")}
            >
              <Grid size={18} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={cn("p-2 rounded-lg transition-all", viewMode === 'list' ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500")}
            >
              <List size={18} />
            </button>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={cn(
                "px-5 py-2 rounded-xl text-xs font-black uppercase tracking-widest whitespace-nowrap border-2 transition-all",
                activeCategory === cat 
                  ? "bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-100" 
                  : "bg-white border-slate-100 text-slate-500 hover:border-slate-200"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className={cn(
        "flex-1 overflow-y-auto no-scrollbar pb-8",
        viewMode === 'grid' ? "grid grid-cols-2 lg:grid-cols-3 gap-4" : "space-y-2"
      )}>
        <AnimatePresence mode="popLayout" initial={false}>
          {isLoading ? (
            // Loading Skeletons
            [1, 2, 3, 4, 5, 6].map(i => (
              <motion.div
                key={`skeleton-${i}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <ServiceSkeleton viewMode={viewMode} />
              </motion.div>
            ))
          ) : filteredServices.length === 0 ? (
            // No Results
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="col-span-full py-20 flex flex-col items-center justify-center text-slate-300"
            >
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                <Search size={32} />
              </div>
              <p className="font-black text-sm uppercase tracking-widest">No services found</p>
              <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase">Try adjusting your search or filters</p>
            </motion.div>
          ) : (
            // Service List
            filteredServices.map(service => (
              <motion.button
                key={service.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onClick={() => onSelect(service)}
                className={cn(
                  "group relative bg-white border border-slate-100 transition-all active:scale-[0.98] text-left",
                  viewMode === 'grid' 
                    ? "flex flex-col p-5 rounded-[2rem] hover:border-indigo-500 hover:shadow-xl hover:shadow-indigo-50" 
                    : "flex items-center justify-between p-4 rounded-2xl hover:bg-indigo-50"
                )}
              >
                {service.image_url ? (
                  <div className="w-full h-32 rounded-2xl overflow-hidden mb-4 bg-slate-100">
                    <img src={service.image_url} alt={service.name} className="w-full h-full object-cover group-hover:scale-110 transition-all duration-500" />
                  </div>
                ) : (
                  viewMode === 'grid' && (
                    <div className="w-full h-24 rounded-2xl bg-slate-50 flex items-center justify-center mb-4 text-slate-300">
                      <Zap size={32} />
                    </div>
                  )
                )}

                <div className="flex-1">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">{service.category}</p>
                  <h3 className="font-bold text-slate-800 leading-tight mb-2 pr-4">{service.name}</h3>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-lg">{service.duration_minutes}m</span>
                    {service.required_gender === 'female' && <span className="text-[10px] font-bold text-pink-500 border border-pink-200 px-1.5 rounded uppercase">F</span>}
                    {service.required_gender === 'male' && <span className="text-[10px] font-bold text-blue-500 border border-blue-200 px-1.5 rounded uppercase">M</span>}
                  </div>
                </div>

                <div className={cn(
                  "font-black text-indigo-600",
                  viewMode === 'grid' ? "mt-4 text-xl" : "text-lg"
                )}>
                  {formatCurrency(service.price)}
                </div>
              </motion.button>
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
