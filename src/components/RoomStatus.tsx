
import React from 'react';
import { useApp } from '../context/AppContext';
import { Smartphone, Clock, User, LogIn } from 'lucide-react';
import { cn } from '../lib/utils';

export default function RoomStatus() {
  const { state } = useApp();

  return (
    <div className="flex-1 p-8 overflow-y-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-3xl font-black tracking-tight">ROOM ALLOCATION</h2>
          <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Real-time availability monitoring</p>
        </div>
        <div className="flex items-center gap-4">
           <div className="flex items-center gap-2 bg-emerald-50 px-3 py-1 rounded-full text-emerald-600 text-[10px] font-black uppercase tracking-widest border border-emerald-100">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
             {state.rooms.filter(r => r.status === 'VACANT').length} Available
           </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
        {state.rooms.map(room => (
          <div 
            key={room.id}
            className={cn(
              "p-6 rounded-[2.5rem] border-2 transition-all flex flex-col h-64",
              room.status === 'VACANT' ? "bg-white border-slate-100 hover:border-indigo-500 hover:shadow-xl hover:shadow-indigo-50" : "bg-slate-900 border-slate-900 text-white"
            )}
          >
            <div className="flex-1">
              <div className={cn(
                "w-12 h-12 rounded-2xl flex items-center justify-center text-xl mb-4",
                room.status === 'VACANT' ? "bg-indigo-50 text-indigo-600" : "bg-white/10 text-white"
              )}>
                {room.type === 'double' ? '👯' : '👤'}
              </div>
              <h3 className="text-xl font-black tracking-tight">{room.name}</h3>
              <p className={cn(
                "text-[10px] font-bold uppercase tracking-widest",
                room.status === 'VACANT' ? "text-slate-400" : "text-slate-500"
              )}>{room.type} Suite</p>
            </div>

            <div className="flex flex-col gap-2">
               {room.status === 'OCCUPIED' ? (
                 <div className="space-y-1">
                    <div className="flex items-center gap-2 text-indigo-400">
                       <Clock size={14} />
                       <span className="text-xs font-black">45:12 REMAINING</span>
                    </div>
                    <p className="text-[10px] font-bold opacity-60">Technician: RANI</p>
                 </div>
               ) : (
                 <button className="w-full py-3 bg-slate-100 rounded-2xl text-[10px] font-black uppercase text-slate-600 hover:bg-slate-200 transition-all">
                    Quick Assign
                 </button>
               )}
            </div>
          </div>
        ))}
        
        {/* Mock more rooms */}
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="p-6 rounded-[2.5rem] bg-white border-2 border-slate-100 flex flex-col h-64 opacity-40 grayscale">
             <div className="flex-1">
                <div className="w-12 h-12 bg-slate-100 rounded-2xl" />
                <div className="w-20 h-4 bg-slate-100 rounded mt-4" />
             </div>
             <div className="w-full h-10 bg-slate-100 rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}
