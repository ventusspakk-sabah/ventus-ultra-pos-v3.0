
import React from 'react';
import { useApp } from '../context/AppContext';
import { motion, AnimatePresence } from 'motion/react';
import { LogOut, X, User } from 'lucide-react';
import { cn } from '../lib/utils';

export default function SidebarMenu({ isOpen, onClose, activePath, onNavigate }: { 
  isOpen: boolean; 
  onClose: () => void;
  activePath: string;
  onNavigate: (path: string) => void;
}) {
  const { state, dispatch } = useApp();

  const handleLogout = () => {
    if (confirm('Authorize Logout: End current session?')) {
      dispatch({ type: 'SET_USER', payload: null });
      localStorage.removeItem('ventus_user');
      localStorage.removeItem('ventus_shift');
    }
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      <motion.aside
        initial={false}
        animate={{ x: isOpen ? 0 : -320 }}
        className={cn(
          "fixed inset-y-0 left-0 w-[320px] bg-slate-900 text-white z-50 flex flex-col shadow-2xl transition-all lg:relative lg:translate-x-0",
          !isOpen && "hidden lg:flex"
        )}
      >
        <div className="p-8 flex items-center justify-between mb-8 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center font-black text-2xl shadow-lg shadow-indigo-500/20">V</div>
            <h2 className="font-black text-xl tracking-tighter">VENTUS</h2>
          </div>
          <button onClick={onClose} className="lg:hidden p-2 hover:bg-white/10 rounded-xl">
            <X size={24} />
          </button>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          {state.menuItems.map(item => (
            <button
              key={item.id}
              onClick={() => {
                onNavigate(item.path);
                onClose();
              }}
              className={cn(
                "w-full flex items-center gap-4 px-6 py-4 rounded-2xl font-bold text-sm transition-all",
                activePath === item.path 
                  ? "bg-indigo-600 text-white shadow-xl shadow-indigo-600/20" 
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              )}
            >
              <span className="text-xl">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-6">
          <div className="bg-white/5 rounded-2xl p-6 mb-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center">
                <User size={20} className="text-slate-400" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">{state.user?.role}</p>
                <p className="font-bold text-sm">{state.user?.name}</p>
              </div>
            </div>
            
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-red-600/10 hover:bg-red-600 text-red-500 hover:text-white rounded-xl text-sm font-black transition-all"
            >
              <LogOut size={16} /> END SESSION
            </button>
          </div>
          
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest px-2">
            <span>v2.4.0-ULTRA</span>
            <span className={cn(
              "flex items-center gap-1",
              state.online ? "text-emerald-500" : "text-amber-500"
            )}>
              <div className={cn("w-1.5 h-1.5 rounded-full", state.online ? "bg-emerald-500" : "bg-amber-500")} />
              {state.online ? 'Terminal Online' : 'Local Mode'}
            </span>
          </div>
        </div>
      </motion.aside>
    </>
  );
}
