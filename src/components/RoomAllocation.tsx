
import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { motion, AnimatePresence } from 'motion/react';
import { Layout, Grid, Map as MapIcon, Plus, UserPlus, Trash2, Save, X, Info } from 'lucide-react';
import { FloorAsset, Order } from '../types';
import { cn } from '../lib/utils';

import DispatchModal from './modals/DispatchModal';

export default function RoomAllocation() {
  const { state, dispatch } = useApp();
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [showDesigner, setShowDesigner] = useState(false);
  const [dispatchModal, setDispatchModal] = useState<{ open: boolean; order: Order | null }>({ open: false, order: null });

  // Active orders aggregated by room
  const activeOrders = state.orders.filter(o => o.status !== 'completed' && o.status !== 'cancelled' && !o.is_void);

  const handleDispatch = (orderId: string, assignments: { technicianId: string, itemId: string }[]) => {
    const order = state.orders.find(o => o.id === orderId);
    if (!order) return;

    const assignedTherapists = assignments.map(a => {
      const tech = state.technicians.find(t => t.id === a.technicianId);
      return {
        id: tech?.id || '',
        name: tech?.name || '',
        assignedComm: 0, // Calculated later or use base
        assignedTime: 60, // Placeholder
      };
    });

    dispatch({
      type: 'UPDATE_ORDERS',
      payload: state.orders.map(o => o.id === orderId ? { ...o, status: 'assigned', therapists: assignedTherapists } : o)
    });
  };

  return (
    <div className="flex-1 flex flex-col bg-[#f8fafc] overflow-hidden">
      <header className="p-6 bg-white border-b border-slate-100 flex flex-wrap items-center justify-between shrink-0 gap-4 shadow-sm z-10">
        <div className="flex items-center gap-6">
          <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200 shadow-inner">
            <button 
              onClick={() => setViewMode('map')}
              className={cn(
                "px-6 py-2.5 rounded-xl font-black text-xs transition-all flex items-center gap-2",
                viewMode === 'map' ? "bg-white shadow-md text-indigo-600" : "text-slate-500 hover:text-slate-700"
              )}
            >
              <MapIcon size={16} /> FLOOR MAP
            </button>
            <button 
              onClick={() => setViewMode('list')}
              className={cn(
                "px-6 py-2.5 rounded-xl font-black text-xs transition-all flex items-center gap-2",
                viewMode === 'list' ? "bg-white shadow-md text-indigo-600" : "text-slate-500 hover:text-slate-700"
              )}
            >
              <Grid size={16} /> GRID VIEW
            </button>
          </div>

          <div className="flex gap-2">
            <div className="bg-emerald-50 border border-emerald-100 px-4 py-2 rounded-xl flex flex-col items-center">
              <span className="text-[8px] font-black text-emerald-500 uppercase tracking-widest">Available</span>
              <span className="text-sm font-black text-emerald-700">12</span>
            </div>
            <div className="bg-rose-50 border border-rose-100 px-4 py-2 rounded-xl flex flex-col items-center">
              <span className="text-[8px] font-black text-rose-500 uppercase tracking-widest">Occupied</span>
              <span className="text-sm font-black text-rose-700">4</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowDesigner(true)}
            className="hidden md:flex items-center gap-2 px-6 py-3 bg-white border-2 border-slate-200 text-slate-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:border-indigo-600 hover:text-indigo-600 transition-all shadow-sm"
          >
            <Layout size={18} /> Designer
          </button>
          <button className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl hover:bg-black active:scale-95 transition-all">
            <UserPlus size={18} /> Quick Dispatch
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-auto p-10 bg-slate-50 relative no-scrollbar">
        {viewMode === 'map' ? (
          <FloorMap assets={state.floorAssets} orders={activeOrders} />
        ) : (
          <RoomGrid orders={activeOrders} onAssign={(order) => setDispatchModal({ open: true, order })} />
        )}
      </div>

      <AnimatePresence>
        {showDesigner && (
          <ProDesigner onClose={() => setShowDesigner(false)} />
        )}
      </AnimatePresence>

      {dispatchModal.open && dispatchModal.order && (
        <DispatchModal 
          isOpen={dispatchModal.open}
          order={dispatchModal.order}
          onClose={() => setDispatchModal({ open: false, order: null })}
          onConfirm={(assignments) => {
            handleDispatch(dispatchModal.order!.id, assignments);
            setDispatchModal({ open: false, order: null });
          }}
        />
      )}
    </div>
  );
}

function FloorMap({ assets, orders }: { assets: FloorAsset[], orders: Order[] }) {
  if (assets.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center opacity-30">
        <MapIcon size={80} className="mb-6" />
        <p className="font-black text-xl tracking-widest uppercase">No Floor Plan Configured</p>
      </div>
    );
  }

  return (
    <div className="relative mx-auto bg-white shadow-2xl rounded-[40px] border-[12px] border-white ring-1 ring-slate-200 overflow-hidden" 
         style={{ width: '1200px', height: '800px', backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)', backgroundSize: '30px 30px' }}>
      {assets.map(asset => (
        <div 
          key={asset.id}
          className={cn(
            "absolute flex flex-col items-center justify-center transition-all",
            asset.type === 'room' ? "cursor-pointer rounded-2xl border-2 border-slate-100 bg-slate-50/50 hover:border-indigo-400 hover:shadow-lg" : "pointer-events-none opacity-50"
          )}
          style={{ top: asset.y, left: asset.x, width: asset.w, height: asset.h }}
        >
          {asset.type === 'room' ? (
            <>
              <span className="font-black text-slate-800 tracking-tighter text-xl uppercase">{asset.label}</span>
              <span className="text-[9px] font-bold text-slate-400 uppercase mt-1">Cap: {asset.capacity}</span>
            </>
          ) : (
            <div className="w-full h-full bg-slate-800 rounded-sm" />
          )}
        </div>
      ))}
    </div>
  );
}

function RoomGrid({ orders, onAssign }: { orders: Order[], onAssign: (order: Order) => void }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {orders.map(order => (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          key={order.id} 
          className="bg-white rounded-[32px] overflow-hidden border-2 border-transparent shadow-sm hover:shadow-xl transition-all group flex flex-col"
        >
          <div className="bg-slate-900 text-white p-6 flex justify-between items-center shrink-0">
             <div>
                <h3 className="text-2xl font-black tracking-tight leading-none uppercase">Room: TBD</h3>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">#{order.order_no}</p>
             </div>
             <div className="text-right">
                <span className="text-3xl font-mono font-black text-indigo-400 leading-none">60<span className="text-xs uppercase ml-1">min</span></span>
             </div>
          </div>
          <div className="p-8 flex-1 space-y-6">
             <div className="flex justify-between items-center border-b border-slate-50 pb-4">
                <div>
                   <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Customer</p>
                   <p className="font-black text-slate-800">{order.customer_name}</p>
                </div>
                <div className="text-right">
                   <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Assigned</p>
                   <div className="flex gap-1 justify-end">
                      {order.therapists && order.therapists.length > 0 ? (
                        order.therapists.map(t => <span key={t.id} className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-[10px] font-black text-emerald-600 border-2 border-white shadow-sm" title={t.name}>{t.name.charAt(0)}</span>)
                      ) : (
                        <span className="w-8 h-8 rounded-full bg-slate-100 border-2 border-dashed border-slate-200" title="Unassigned" />
                      )}
                   </div>
                </div>
             </div>
             <div>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Service Overview</p>
                <div className="flex flex-wrap gap-2">
                   {order.items.map(item => (
                     <div key={item.id} className="group/item relative">
                        <span className="text-[10px] font-black uppercase tracking-widest bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200 block">
                          {item.service_name}
                        </span>
                        {item.selected_modifiers && item.selected_modifiers.length > 0 && (
                          <div className="absolute top-full left-0 mt-1 hidden group-hover/item:block z-20 bg-slate-800 text-white p-2 rounded-lg shadow-xl w-max">
                             {item.selected_modifiers.map(m => (
                               <p key={m.id} className="text-[8px] font-black uppercase tracking-widest">+ {m.name}</p>
                             ))}
                          </div>
                        )}
                     </div>
                   ))}
                </div>
             </div>
          </div>
          <div className="p-5 bg-slate-50 border-t border-slate-100 flex gap-3">
             <button 
              onClick={() => onAssign(order)}
              className="flex-1 py-4 bg-white border-2 border-slate-200 text-slate-700 font-black rounded-2xl text-[10px] uppercase tracking-widest hover:border-indigo-600 hover:text-indigo-600 transition-all shadow-sm"
             >
               {order.status === 'assigned' || order.status === 'in_progress' ? 'Re-assign Tech' : 'Assign Tech'}
             </button>
             <button className="flex-1 py-4 bg-slate-900 text-white font-black rounded-2xl text-[10px] uppercase tracking-widest shadow-lg hover:bg-black transition-all">Finalize Room</button>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function ProDesigner({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useApp();
  const [assets, setAssets] = useState<FloorAsset[]>(state.floorAssets);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const handleSave = () => {
    dispatch({ type: 'UPDATE_FLOOR_ASSETS', payload: assets });
    onClose();
  };

  const addAsset = (type: FloorAsset['type']) => {
    const newAsset: FloorAsset = {
      id: 'FA-' + Date.now(),
      type,
      x: 100,
      y: 100,
      w: type === 'room' ? 180 : 120,
      h: type === 'room' ? 180 : 20,
      label: type === 'room' ? 'V' + (assets.filter(a => a.type === 'room').length + 1) : undefined,
      capacity: type === 'room' ? 1 : undefined
    };
    setAssets([...assets, newAsset]);
    setSelectedId(newAsset.id);
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-slate-200 flex flex-col overflow-hidden"
    >
      <header className="p-6 bg-slate-900 text-white flex items-center justify-between shrink-0 shadow-2xl z-20">
        <div className="flex items-center gap-6">
           <h3 className="text-xl font-black tracking-widest uppercase flex items-center gap-3">
              <span className="text-2xl text-indigo-400">📐</span> PRO FLOOR DESIGNER
           </h3>
           <div className="h-6 w-px bg-white/10" />
           <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">DRAG AND DROP TO POSITION ELEMENTS</p>
        </div>
        <div className="flex items-center gap-4">
           <button 
             onClick={onClose}
             className="px-6 py-3 bg-white/5 border border-white/10 text-slate-400 rounded-2xl font-black text-xs uppercase tracking-widest hover:text-white transition-all"
           >
             Cancel
           </button>
           <button 
             onClick={handleSave}
             className="px-8 py-3 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-600/30 hover:bg-indigo-500 active:scale-95 transition-all"
           >
             Commit Layout
           </button>
        </div>
      </header>

      <div className="flex-1 relative overflow-auto p-20 bg-slate-300 no-scrollbar">
         <div 
           className="relative mx-auto bg-white shadow-2xl rounded-[40px] border-[12px] border-white ring-1 ring-slate-200 group"
           style={{ width: '1200px', height: '800px', backgroundImage: 'linear-gradient(#f1f5f9 2px, transparent 2px), linear-gradient(90deg, #f1f5f9 2px, transparent 2px)', backgroundSize: '40px 40px' }}
         >
            {assets.map(asset => {
              const isSelected = selectedId === asset.id;
              return (
                <div 
                  key={asset.id}
                  onClick={(e) => { e.stopPropagation(); setSelectedId(asset.id); }}
                  className={cn(
                    "absolute transition-shadow flex flex-col items-center justify-center",
                    asset.type === 'room' ? "rounded-2xl border-2 border-slate-200" : "bg-slate-800",
                    isSelected && "ring-4 ring-indigo-500 z-10 shadow-2xl"
                  )}
                  style={{ top: asset.y, left: asset.x, width: asset.w, height: asset.h }}
                >
                  {asset.type === 'room' && (
                    <>
                      <span className="font-black text-slate-900 text-lg uppercase">{asset.label}</span>
                      <div className="absolute right-[-10px] bottom-[-10px] w-5 h-5 bg-indigo-600 rounded-full cursor-nwse-resize" />
                    </>
                  )}
                </div>
              );
            })}
         </div>
      </div>

      <footer className="p-8 bg-white/90 backdrop-blur-xl border-t border-slate-200 shadow-[0_-10px_40px_rgba(0,0,0,0.1)] flex items-center gap-8 justify-center shrink-0">
          <div className="flex items-center gap-4 pr-8 border-r border-slate-200">
             <button onClick={() => addAsset('room')} className="flex flex-col items-center gap-2 group transition-all">
                <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center text-2xl border-2 border-indigo-100 group-hover:bg-indigo-600 group-hover:text-white group-hover:scale-110">🔲</div>
                <span className="text-[10px] font-black uppercase text-slate-500 group-hover:text-indigo-600">New Room</span>
             </button>
             <button onClick={() => addAsset('wall')} className="flex flex-col items-center gap-2 group transition-all">
                <div className="w-16 h-16 bg-slate-50 text-slate-600 rounded-2xl flex items-center justify-center text-2xl border-2 border-slate-200 group-hover:bg-slate-800 group-hover:text-white group-hover:scale-110">🧱</div>
                <span className="text-[10px] font-black uppercase text-slate-500 group-hover:text-slate-800">Static Wall</span>
             </button>
          </div>
          
          <div className="flex-1 flex items-center gap-6 max-w-2xl bg-slate-50 p-4 rounded-3xl border border-slate-100 shadow-inner">
             {selectedId ? (
                <div className="flex items-center gap-8 w-full animate-in fade-in slide-in-from-bottom-2">
                   <div className="flex flex-col gap-1.5">
                      <span className="text-[8px] font-black uppercase text-indigo-400 tracking-widest ml-1">Asset ID</span>
                      <span className="bg-white px-4 py-2.5 rounded-xl border border-slate-200 font-mono text-xs font-bold text-slate-500 uppercase">{selectedId.slice(-6)}</span>
                   </div>
                   <div className="flex flex-col gap-1.5">
                      <span className="text-[8px] font-black uppercase text-indigo-400 tracking-widest ml-1">Asset Label</span>
                      <input 
                        type="text" 
                        value={assets.find(a => a.id === selectedId)?.label || ''}
                        onChange={(e) => {
                          setAssets(assets.map(a => a.id === selectedId ? { ...a, label: e.target.value } : a));
                        }}
                        className="bg-white px-4 py-2 rounded-xl border border-slate-200 font-black text-sm text-slate-800 outline-none focus:ring-2 ring-indigo-500"
                      />
                   </div>
                   <div className="flex-1" />
                   <button 
                     onClick={() => { setAssets(assets.filter(a => a.id !== selectedId)); setSelectedId(null); }}
                     className="p-3 bg-rose-50 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all shadow-sm"
                   >
                     <Trash2 size={20} />
                   </button>
                </div>
             ) : (
               <div className="flex items-center gap-4 text-slate-400">
                  <Info size={18} />
                  <p className="text-xs font-bold uppercase tracking-widest">Select an element to adjust parameters</p>
               </div>
             )}
          </div>
      </footer>
    </motion.div>
  );
}
