import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { Order, Technician, CartItem } from '../../types';
import { X, Check, Search, ShieldCheck, AlertCircle } from 'lucide-react';
import { cn } from '../../lib/utils';

interface DispatchModalProps {
  isOpen: boolean;
  order: Order;
  onClose: () => void;
  onConfirm: (assignments: { technicianId: string; itemId: string }[]) => void;
}

export default function DispatchModal({ isOpen, order, onClose, onConfirm }: DispatchModalProps) {
  const { state } = useApp();
  const [assignments, setAssignments] = useState<{ [itemId: string]: string | null }>({});
  const [searchTerm, setSearchTerm] = useState('');

  // Calculate required skills for each item
  const itemRequirements = useMemo(() => {
    return order.items.reduce((acc, item) => {
      const service = state.services.find(s => s.id === item.service_id);
      const skills = [...(service?.required_skills || [])];
      item.selected_modifiers?.forEach(m => {
        if (m.required_skills) {
          skills.push(...m.required_skills);
        }
      });
      acc[item.id] = Array.from(new Set(skills));
      return acc;
    }, {} as { [itemId: string]: string[] });
  }, [order.items, state.services]);

  const filteredTechnicians = useMemo(() => {
    return state.technicians.filter(t => 
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.skills.some(s => s.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [state.technicians, searchTerm]);

  const handleAssign = (itemId: string, techId: string) => {
    setAssignments(prev => ({ ...prev, [itemId]: techId }));
  };

  const isComplete = order.items.every(item => assignments[item.id]);

  const handleConfirm = () => {
    const finalAssignments = Object.entries(assignments)
      .filter(([_, techId]) => techId !== null)
      .map(([itemId, techId]) => ({ itemId, technicianId: techId as string }));
    onConfirm(finalAssignments);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 sm:p-12">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#020617]/80 backdrop-blur-md"
          />
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="relative w-full max-w-5xl bg-[#0f1728] text-slate-100 border border-slate-800 rounded-[40px] shadow-[0_28px_90px_rgba(2,6,23,0.55)] overflow-hidden flex flex-col h-[85vh]"
          >
            <header className="p-8 border-b border-slate-800 flex justify-between items-center shrink-0">
              <div>
                <h2 className="text-2xl font-black text-slate-100 tracking-tight uppercase">Strategic Dispatch</h2>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                  Assigning technicians for Order #{order.order_no}
                </p>
              </div>
              <button 
                onClick={onClose}
                className="p-3 hover:bg-slate-900 rounded-full text-slate-400 transition-all border border-slate-700"
              >
                <X size={24} />
              </button>
            </header>

            <div className="flex-1 flex overflow-hidden">
               {/* Left Side: Order Items */}
               <div className="w-1/3 border-r border-slate-800 overflow-y-auto p-8 space-y-4 no-scrollbar bg-[#0b1220]">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Required Assignments</p>
                  {order.items.map((item) => {
                    const isAssigned = !!assignments[item.id];
                    const selectedTech = state.technicians.find(t => t.id === assignments[item.id]);
                    const reqSkills = itemRequirements[item.id];

                    return (
                      <div 
                        key={item.id} 
                        className={cn(
                          "p-5 rounded-3xl border-2 transition-all",
                          isAssigned ? "bg-[#0f1728] border-emerald-400/40 shadow-sm" : "bg-[#0f1728] border-slate-800"
                        )}
                      >
                         <h4 className="font-black text-slate-100 text-sm uppercase truncate mb-1">{item.service_name}</h4>
                         <div className="flex flex-wrap gap-1 mb-4">
                            {reqSkills.map(skill => (
                              <span key={skill} className="px-2 py-0.5 bg-cyan-400/10 text-cyan-200 rounded text-[8px] font-black uppercase tracking-tighter">
                                {skill}
                              </span>
                            ))}
                            {reqSkills.length === 0 && <span className="text-[8px] font-black text-slate-300 uppercase">No Skill Req.</span>}
                         </div>

                         {isAssigned ? (
                           <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                 <div className="w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center text-white text-xs font-black">
                                    {selectedTech?.name.charAt(0)}
                                 </div>
                                 <div>
                                    <p className="text-xs font-black text-slate-100">{selectedTech?.name}</p>
                                    <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Technician Active</p>
                                 </div>
                              </div>
                              <button 
                                onClick={() => handleAssign(item.id, null as any)}
                                className="text-[10px] font-black text-rose-500 uppercase hover:underline"
                              >
                                Revoke
                              </button>
                           </div>
                         ) : (
                           <div className="flex items-center gap-2 text-rose-500 animate-pulse">
                              <AlertCircle size={14} />
                              <span className="text-[10px] font-black uppercase tracking-widest">Unassigned</span>
                           </div>
                         )}
                      </div>
                    );
                  })}
               </div>

               {/* Right Side: Technician Selection */}
               <div className="flex-1 flex flex-col overflow-hidden bg-[#0f1728]">
                  <div className="p-8 border-b border-slate-800 shrink-0">
                     <div className="relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
                        <input 
                          type="text" 
                          placeholder="Search technicians by name or skill..."
                          value={searchTerm}
                          onChange={e => setSearchTerm(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 p-5 pl-14 rounded-2xl font-bold text-sm text-slate-100 outline-none focus:ring-2 ring-cyan-400 transition-all"
                        />
                     </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-8 grid grid-cols-1 md:grid-cols-2 gap-4 no-scrollbar">
                     {filteredTechnicians.map((tech) => {
                        const isAvailable = tech.status === 'idle';
                        
                        return (
                          <div 
                            key={tech.id}
                            className={cn(
                              "p-6 rounded-[32px] border-2 transition-all flex flex-col relative group",
                              isAvailable ? "bg-[#0b1220] border-slate-800 hover:border-cyan-400/30" : "bg-slate-900 border-slate-800 opacity-60 grayscale"
                            )}
                          >
                             <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-4">
                                   <div className={cn(
                                     "w-12 h-12 rounded-2xl flex items-center justify-center text-xl font-black text-white shadow-lg",
                                     tech.gender === 'female' ? "bg-pink-500" : "bg-blue-500"
                                   )}>
                                      {tech.name.charAt(0)}
                                   </div>
                                   <div>
                                      <h3 className="font-black text-slate-100 uppercase tracking-tight">{tech.name}</h3>
                                      <div className="flex items-center gap-2">
                                         <span className={cn(
                                           "w-1.5 h-1.5 rounded-full",
                                           isAvailable ? "bg-emerald-500" : "bg-rose-500"
                                         )} />
                                         <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{tech.status}</span>
                                      </div>
                                   </div>
                                </div>
                                <div className="flex gap-1">
                                   {tech.skills.slice(0, 2).map(skill => (
                                     <span key={skill} className="px-2 py-0.5 bg-slate-900 rounded text-[8px] font-black uppercase text-slate-400 tracking-tighter border border-slate-700">
                                        {skill}
                                     </span>
                                   ))}
                                </div>
                             </div>

                             <div className="flex-1" />

                             <div className="flex gap-2 mt-4 pt-4 border-t border-slate-800">
                                {order.items.map(item => {
                                  const reqSkills = itemRequirements[item.id];
                                  const hasSkills = reqSkills.every(s => tech.skills.includes(s));
                                  const isAssignedToThis = assignments[item.id] === tech.id;

                                  return (
                                    <button
                                      key={item.id}
                                      disabled={!isAvailable || !hasSkills || (!!assignments[item.id] && !isAssignedToThis)}
                                      onClick={() => handleAssign(item.id, tech.id)}
                                      className={cn(
                                        "flex-1 py-2 rounded-xl text-[8px] font-black uppercase tracking-widest transition-all",
                                        isAssignedToThis 
                                          ? "bg-emerald-500 text-white shadow-lg shadow-emerald-950/30" 
                                          : !hasSkills 
                                            ? "bg-rose-400/10 text-rose-300 cursor-not-allowed"
                                            : "bg-slate-900 text-slate-300 hover:bg-cyan-400/15 hover:text-cyan-200 border border-slate-700"
                                      )}
                                      title={!hasSkills ? "Missing required skills: " + reqSkills.filter(s => !tech.skills.includes(s)).join(', ') : ''}
                                    >
                                       {isAssignedToThis ? 'Assigned' : item.service_name.slice(0, 8)}
                                    </button>
                                  );
                                })}
                             </div>
                             
                             {!isAvailable && (
                               <div className="absolute inset-0 bg-[#020617]/45 flex items-center justify-center rounded-[32px] pointer-events-none">
                                  <div className="bg-[#0f1728]/90 px-4 py-2 rounded-full shadow-sm border border-slate-700">
                                     <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest">Engaged</span>
                                  </div>
                               </div>
                             )}
                          </div>
                        );
                     })}
                  </div>
               </div>
            </div>

            <footer className="p-8 bg-[#0b1220] border-t border-slate-800 shrink-0">
               <button 
                onClick={handleConfirm}
                disabled={!isComplete}
                className={cn(
                  "w-full py-5 rounded-3xl font-black text-sm uppercase tracking-widest transition-all flex items-center justify-center gap-3 shadow-xl",
                  isComplete 
                    ? "bg-cyan-300 text-slate-950 shadow-cyan-950/20 hover:bg-cyan-200" 
                    : "bg-slate-900 border-2 border-slate-700 text-slate-500 cursor-not-allowed"
                )}
               >
                 {isComplete ? (
                   <>Complete Dispatch & Start Tracking <ShieldCheck size={20} /></>
                 ) : (
                   <>Awaiting Full Assignment</>
                 )}
               </button>
            </footer>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
