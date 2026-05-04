
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Plus, Edit3, Trash2, Clock, DollarSign, Users, ChevronRight, X, Save } from 'lucide-react';
import { Service } from '../types';
import { cn, formatCurrency } from '../lib/utils';

export default function ServiceManagement() {
  const { state, dispatch } = useApp();
  const [editingService, setEditingService] = useState<Service | null>(null);

  const handleDelete = (id: string) => {
    if (confirm('Critical: Permanently delete this service? All linked history will remain but service will be de-indexed.')) {
      dispatch({ type: 'UPDATE_SERVICES', payload: state.services.filter(s => s.id !== id) });
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#f8fafc] overflow-hidden">
      <header className="p-8 bg-white border-b border-slate-100 flex justify-between items-center shrink-0 shadow-sm z-10">
        <div className="flex items-center gap-6">
          <div className="w-14 h-14 bg-slate-900 rounded-2xl flex items-center justify-center text-white shadow-lg text-2xl">💆</div>
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase">Product & Marketing Engine</h2>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Manage services, durations and technician commissions</p>
          </div>
        </div>
        <button 
           onClick={() => setEditingService({
             id: 'S' + Date.now(),
             name: '',
             price: 0,
             duration_minutes: 60,
             category: 'Massage',
             commission_rule_type: 'fixed',
             commission_config: 0,
             is_active: true,
             sort_order: state.services.length + 1
           })}
           className="px-8 py-3.5 bg-indigo-600 text-white rounded-2xl font-black text-xs shadow-xl shadow-indigo-200 active:scale-95 transition-all uppercase tracking-widest flex items-center gap-2"
        >
          <Plus size={18} /> New Product
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-10 bg-slate-50 no-scrollbar relative">
        {state.services.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full opacity-20">
             <Sparkles size={80} className="mb-6" />
             <p className="font-black text-xl tracking-widest uppercase">Catalog is currently empty</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 pb-32">
            {state.services.map(service => (
              <motion.div 
                layout
                key={service.id}
                className="bg-white rounded-[40px] border-2 border-transparent hover:border-indigo-400 shadow-sm hover:shadow-2xl transition-all duration-300 group overflow-hidden flex flex-col relative"
              >
                <div className="absolute top-5 right-5 z-10 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-full shadow-sm flex items-center gap-2 border border-slate-100">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest">SEO READY</span>
                </div>

                <div className="h-48 bg-slate-100 relative overflow-hidden flex items-center justify-center">
                  {service.image_url ? (
                    <img src={service.image_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="text-6xl opacity-20 group-hover:scale-110 transition-transform duration-500">💆</div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-6">
                     <button 
                       onClick={() => setEditingService(service)}
                       className="w-full py-4 bg-white text-slate-900 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl flex items-center justify-center gap-2"
                     >
                       <Edit3 size={14} /> Configure Params
                     </button>
                  </div>
                  <span className="absolute top-5 left-5 bg-white/90 backdrop-blur px-4 py-1.5 rounded-xl text-[10px] font-black text-indigo-600 shadow-sm uppercase tracking-widest">
                    {service.category}
                  </span>
                </div>

                <div className="p-8 flex-1 flex flex-col">
                  <h3 className="text-xl font-black text-slate-800 mb-2 leading-tight uppercase truncate">{service.name}</h3>
                  <p className="text-4xl font-black text-indigo-600 mb-8 tracking-tighter drop-shadow-sm">
                    {formatCurrency(service.price)}
                  </p>

                  <div className="space-y-3 flex-1 mb-8">
                    <div className="flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-100">
                       <span className="text-[9px] font-black text-slate-400 uppercase flex items-center gap-1.5"><Clock size={12} /> Standard Time</span>
                       <span className="text-xs font-black text-slate-700">{service.duration_minutes}m</span>
                    </div>
                    <div className="flex justify-between items-center bg-emerald-50 p-3 rounded-xl border border-emerald-100">
                       <span className="text-[9px] font-black text-emerald-600 uppercase flex items-center gap-1.5"><DollarSign size={12} /> BASE COMM.</span>
                       <span className="text-xs font-black text-emerald-700">
                         {service.commission_rule_type === 'fixed' ? `RM ${service.commission_config}` : `${service.commission_config}%`}
                       </span>
                    </div>
                  </div>

                  <button 
                    onClick={() => handleDelete(service.id)}
                    className="p-3 text-slate-300 hover:text-rose-500 transition-colors self-end"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {editingService && (
          <ServiceEditorModal service={editingService} onClose={() => setEditingService(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}

function ServiceEditorModal({ service: initialService, onClose }: { service: Service, onClose: () => void }) {
  const { state, dispatch } = useApp();
  const [service, setService] = useState<Service>(initialService);

  const handleSave = () => {
    const updatedServices = state.services.map(s => s.id === service.id ? service : s);
    if (!state.services.find(s => s.id === service.id)) {
      updatedServices.push(service);
    }
    dispatch({ type: 'UPDATE_SERVICES', payload: updatedServices });
    onClose();
  };

  const addModifier = () => {
    const newModifier: any = {
      id: 'MOD-' + Date.now(),
      name: '',
      price_adjustment: 0,
      duration_adjustment: 0
    };
    setService(prev => ({ ...prev, modifiers: [...(prev.modifiers || []), newModifier] }));
  };

  const updateModifier = (id: string, updates: any) => {
    setService(prev => ({
      ...prev,
      modifiers: prev.modifiers?.map(m => m.id === id ? { ...m, ...updates } : m)
    }));
  };

  const removeModifier = (id: string) => {
    setService(prev => ({
      ...prev,
      modifiers: prev.modifiers?.filter(m => m.id !== id)
    }));
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-6"
    >
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="bg-white rounded-[40px] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <header className="p-8 border-b border-slate-100 flex justify-between items-center shrink-0">
          <div>
            <h3 className="text-2xl font-black tracking-tight text-slate-900 uppercase">Product Configuration</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Configure retail price and technician rewards</p>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-slate-100 rounded-full transition-colors flex items-center justify-center text-slate-400"><X /></button>
        </header>

        <div className="p-10 space-y-10 flex-1 overflow-y-auto no-scrollbar">
           <div className="space-y-3">
             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Service Title</label>
             <input 
               type="text" 
               value={service.name}
               onChange={e => setService({ ...service, name: e.target.value })}
               className="w-full bg-slate-50 border-none p-5 rounded-2xl font-black text-xl text-slate-800 focus:ring-2 ring-indigo-500 transition-all outline-none"
             />
           </div>

           <div className="grid grid-cols-2 gap-8">
             <div className="space-y-3">
               <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Market Price (RM)</label>
               <input 
                 type="number" 
                 value={service.price}
                 onChange={e => setService({ ...service, price: parseFloat(e.target.value) || 0 })}
                 className="w-full bg-indigo-50 border-none p-5 rounded-2xl font-black text-2xl text-indigo-600 focus:ring-2 ring-indigo-500 transition-all outline-none"
               />
             </div>
             <div className="space-y-3">
               <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Standard Duration</label>
               <div className="flex bg-slate-50 rounded-2xl overflow-hidden p-1.5 border border-slate-100">
                  <input 
                    type="number" 
                    value={service.duration_minutes}
                    onChange={e => setService({ ...service, duration_minutes: parseInt(e.target.value) || 0 })}
                    className="flex-1 bg-transparent border-none p-4 font-black text-lg text-slate-800 focus:outline-none text-center"
                  />
                  <span className="bg-white px-6 flex items-center font-black text-xs text-slate-500 rounded-xl">MIN</span>
               </div>
             </div>
           </div>

           <div className="space-y-6">
              <div className="flex justify-between items-center px-2">
                 <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Service Modifiers (Upsells)</h4>
                 <button 
                  onClick={addModifier}
                  className="px-4 py-2 bg-slate-900 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-black transition-all"
                 >
                   + Add Modifier
                 </button>
              </div>
              
              <div className="space-y-4">
                 {service.modifiers?.map((mod) => (
                   <div key={mod.id} className="bg-slate-50 p-6 rounded-3xl border border-slate-100 space-y-4 relative group">
                      <button 
                        onClick={() => removeModifier(mod.id)}
                        className="absolute top-4 right-4 p-2 text-slate-300 hover:text-rose-500 transition-all"
                      >
                        <Trash2 size={16} />
                      </button>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <div className="space-y-1.5">
                            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-1">Modifier Name</span>
                            <input 
                              type="text" 
                              value={mod.name}
                              onChange={e => updateModifier(mod.id, { name: e.target.value })}
                              placeholder="e.g. Extra Strength"
                              className="w-full bg-white border border-slate-200 p-3 rounded-xl font-black text-xs text-slate-800 outline-none focus:border-indigo-500 transition-all"
                            />
                         </div>
                         <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                               <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-1">Price +/-</span>
                               <input 
                                 type="number" 
                                 value={mod.price_adjustment}
                                 onChange={e => updateModifier(mod.id, { price_adjustment: parseFloat(e.target.value) || 0 })}
                                 className="w-full bg-white border border-slate-200 p-3 rounded-xl font-black text-xs text-slate-800 outline-none focus:border-indigo-500 transition-all"
                               />
                            </div>
                            <div className="space-y-1.5">
                               <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-1">Time +/-</span>
                               <input 
                                 type="number" 
                                 value={mod.duration_adjustment}
                                 onChange={e => updateModifier(mod.id, { duration_adjustment: parseInt(e.target.value) || 0 })}
                                 className="w-full bg-white border border-slate-200 p-3 rounded-xl font-black text-xs text-slate-800 outline-none focus:border-indigo-500 transition-all"
                               />
                            </div>
                         </div>
                      </div>
                   </div>
                 ))}

                 {(!service.modifiers || service.modifiers.length === 0) && (
                   <div className="py-10 text-center border-2 border-dashed border-slate-100 rounded-3xl">
                      <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">No modifiers defined for this product</p>
                   </div>
                 )}
              </div>
           </div>

           <div className="bg-emerald-50/50 p-8 rounded-[32px] border border-emerald-100 space-y-6">
              <div className="flex justify-between items-center">
                 <h4 className="font-black text-lg text-emerald-800 uppercase tracking-tight">Commission Engine</h4>
                 <div className="flex bg-white p-1 rounded-xl shadow-sm border border-emerald-100">
                    <button 
                      onClick={() => setService({ ...service, commission_rule_type: 'fixed' })}
                      className={cn(
                        "px-4 py-2 rounded-lg font-black text-[10px] uppercase transition-all",
                        service.commission_rule_type === 'fixed' ? "bg-emerald-500 text-white" : "text-emerald-600"
                      )}
                    >
                      Fixed RM
                    </button>
                    <button 
                      onClick={() => setService({ ...service, commission_rule_type: 'percentage' })}
                      className={cn(
                        "px-4 py-2 rounded-lg font-black text-[10px] uppercase transition-all",
                        service.commission_rule_type === 'percentage' ? "bg-emerald-500 text-white" : "text-emerald-600"
                      )}
                    >
                      Percentage %
                    </button>
                 </div>
              </div>
              <div className="space-y-2">
                 <label className="text-[10px] font-black text-emerald-600 uppercase tracking-widest ml-2">Reward Value per Session</label>
                 <input 
                   type="number" 
                   value={service.commission_config}
                   onChange={e => setService({ ...service, commission_config: parseFloat(e.target.value) || 0 })}
                   className="w-full bg-white border-2 border-emerald-100 p-5 rounded-2xl font-black text-3xl text-emerald-700 focus:ring-2 ring-emerald-500 transition-all outline-none text-center"
                 />
              </div>
           </div>
        </div>

        <footer className="p-8 border-t border-slate-100 bg-slate-50/50 shrink-0">
           <button 
            onClick={handleSave}
            className="w-full py-5 bg-indigo-600 text-white rounded-3xl font-black text-sm uppercase tracking-widest shadow-xl shadow-indigo-200 active:scale-[0.98] transition-all flex items-center justify-center gap-3"
           >
             <Save size={18} /> Commit Configuration
           </button>
        </footer>
      </motion.div>
    </motion.div>
  );
}
