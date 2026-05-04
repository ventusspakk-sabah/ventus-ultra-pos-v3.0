
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { motion } from 'motion/react';
import { 
  Building2, 
  Percent, 
  Printer, 
  Lock, 
  Users, 
  Smartphone,
  ChevronRight,
  Save
} from 'lucide-react';
import { cn } from '../lib/utils';

type SettingsTab = 'general' | 'tax' | 'printer' | 'security' | 'staff';

export default function SystemSettings() {
  const { state, dispatch } = useApp();
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');

  const navItems = [
    { id: 'general', icon: Building2, label: 'Store Profile', sub: 'Branding & Localization' },
    { id: 'tax', icon: Percent, label: 'Taxation & SST', sub: 'Calculations & Registration' },
    { id: 'printer', icon: Printer, label: 'Thermal Printer', sub: 'Hardware & Layouts' },
    { id: 'staff', icon: Users, label: 'Staff Management', sub: 'Roster & Access PINs' },
    { id: 'security', icon: Lock, label: 'Terminal Security', sub: 'Admin PIN & Restrictions' },
  ];

  const handleSave = () => {
    // Save logic
    alert('Settings synced to local secure storage');
  };

  return (
    <div className="flex-1 flex bg-[#f8fafc] overflow-hidden">
      {/* Sidebar */}
      <aside className="w-[320px] bg-white border-r border-slate-100 flex flex-col shrink-0 shadow-sm z-10">
        <header className="p-8 border-b border-slate-50 bg-slate-900 text-white">
          <h2 className="text-xl font-black tracking-tight flex items-center gap-3">
            <span className="text-2xl">⚙️</span> CONTROL CENTER
          </h2>
          <p className="text-[9px] text-blue-400 font-bold uppercase tracking-[0.2em] mt-1">Ventus Master Parameters</p>
        </header>
        
        <nav className="flex-1 overflow-y-auto p-4 space-y-2 no-scrollbar">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as SettingsTab)}
                className={cn(
                  "w-full text-left p-5 rounded-2xl transition-all flex flex-col gap-1 group relative",
                  isActive 
                    ? "bg-indigo-600 text-white shadow-xl shadow-indigo-200" 
                    : "hover:bg-slate-50 text-slate-500"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="font-black text-xs uppercase tracking-widest flex items-center gap-3">
                    <item.icon size={18} className={isActive ? "text-white" : "text-slate-400 group-hover:text-indigo-600"} />
                    {item.label}
                  </span>
                  {isActive && <ChevronRight size={16} className="text-white/50" />}
                </div>
                <p className={cn(
                  "text-[9px] font-bold uppercase tracking-wider pl-[30px]",
                  isActive ? "text-indigo-200" : "text-slate-400"
                )}>
                  {item.sub}
                </p>
              </button>
            );
          })}
        </nav>

        <footer className="p-6 bg-white border-t border-slate-50">
          <button 
            onClick={handleSave}
            className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl hover:bg-black active:scale-[0.98] transition-all flex items-center justify-center gap-2"
          >
            <Save size={16} /> Update GLOBAL SYSTEM
          </button>
        </footer>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-12 no-scrollbar">
        <div className="max-w-4xl mx-auto">
          {activeTab === 'general' && <GeneralSettings />}
          {activeTab === 'security' && <SecuritySettings />}
          {activeTab === 'tax' && <TaxSettings />}
          {activeTab === 'printer' && <PrinterSettings />}
          {activeTab === 'staff' && (
            <div className="py-40 text-center opacity-30">
               <Smartphone size={80} className="mx-auto mb-6" />
               <p className="font-black text-xl tracking-widest uppercase">Integration Module Pending</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function TaxSettings() {
  const { state, dispatch } = useApp();
  const [rate, setRate] = useState((state.settings.sstRate * 100).toString());

  const handleSave = () => {
    const newSettings = { ...state.settings, sstRate: parseFloat(rate) / 100 };
    dispatch({ type: 'UPDATE_SETTINGS', payload: newSettings });
    alert('Tax parameters updated and synced.');
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-10">
      <header>
        <h3 className="text-3xl font-black text-slate-800 tracking-tight">TAXATION (SST)</h3>
        <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mt-2">Global tax calculation parameters for Malaysian businesses</p>
      </header>
      
      <div className="bg-white p-10 rounded-[40px] border border-slate-100 shadow-sm space-y-10">
         <div className="grid grid-cols-2 gap-10">
            <div className="space-y-3">
               <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">SST Rate (%)</label>
               <div className="relative group">
                  <input 
                    type="number"
                    value={rate}
                    onChange={e => setRate(e.target.value)}
                    className="w-full bg-slate-50 border-none p-6 rounded-3xl font-black text-4xl text-indigo-600 focus:ring-4 ring-indigo-500/10 transition-all outline-none"
                  />
                  <span className="absolute right-8 top-1/2 -translate-y-1/2 text-2xl font-black text-slate-300">%</span>
               </div>
            </div>
            <div className="space-y-3">
               <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">SST Reg. ID</label>
               <input 
                  type="text"
                  defaultValue={state.settings.sstNumber}
                  className="w-full bg-slate-50 border-none p-6 rounded-3xl font-black text-xl text-slate-800 focus:ring-4 ring-indigo-500/10 transition-all outline-none"
               />
            </div>
         </div>

         <div className="p-8 bg-amber-50 rounded-3xl border border-amber-100 flex items-start gap-6">
            <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center text-2xl shadow-sm border border-amber-200">⚖️</div>
            <div>
              <h4 className="font-black text-amber-800">Compliance Notice</h4>
              <p className="text-xs font-bold text-amber-700/70 mt-1">Changing tax rates will affect all pending checkouts immediately. Historical records remain locked to their original rates.</p>
            </div>
         </div>
         
         <button 
          onClick={handleSave}
          className="w-full py-5 bg-indigo-600 text-white rounded-3xl font-black text-sm uppercase tracking-widest shadow-xl shadow-indigo-100 transition-all hover:bg-slate-900"
         >
           Authorize Tax Table Update
         </button>
      </div>
    </motion.div>
  );
}

function PrinterSettings() {
  const { state } = useApp();
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-10">
      <header>
        <h3 className="text-3xl font-black text-slate-800 tracking-tight">RECEIPT TOPOLOGY</h3>
        <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mt-2">Thermal printing layouts and hardware handshake</p>
      </header>
      
      <div className="bg-white p-10 rounded-[40px] border border-slate-100 shadow-sm space-y-10">
         <div className="flex items-center justify-between p-8 bg-slate-50 rounded-3xl border border-slate-100">
            <div className="flex items-center gap-6">
               <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center text-2xl shadow-sm border border-slate-200">🖨️</div>
               <div>
                  <p className="text-xs font-black text-slate-800 uppercase">Auto-Print on Checkout</p>
                  <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1">Automatic command to system spooler</p>
               </div>
            </div>
            <div className="w-14 h-8 bg-indigo-600 rounded-full relative p-1 cursor-pointer">
               <div className="absolute right-1 w-6 h-6 bg-white rounded-full" />
            </div>
         </div>

         <div className="space-y-4">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Footer Branding Legend</label>
            <textarea 
              rows={4}
              defaultValue={state.settings.printSettings.footerText}
              className="w-full bg-slate-50 border-none p-6 rounded-3xl font-bold text-sm text-slate-600 focus:ring-4 ring-indigo-500/10 transition-all outline-none resize-none no-scrollbar"
            />
         </div>

         <div className="grid grid-cols-2 gap-8">
            <button className="py-6 bg-slate-100 border border-slate-200 rounded-3xl font-black text-xs uppercase tracking-[0.2em] text-slate-500 hover:bg-slate-200 transition-all">Print Test Label</button>
            <button className="py-6 bg-slate-900 text-white rounded-3xl font-black text-xs uppercase tracking-[0.2em] shadow-xl hover:bg-black transition-all">Assign Cloud Spooler</button>
         </div>
      </div>
    </motion.div>
  );
}

function GeneralSettings() {
  const { state } = useApp();
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-10">
      <header>
        <h3 className="text-3xl font-black text-slate-800 tracking-tight">STORE PROFILE</h3>
        <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mt-2">Brand identity and terminal localization</p>
      </header>
      
      <div className="bg-white p-10 rounded-[40px] border border-slate-100 shadow-sm space-y-8">
        <div className="space-y-3">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">Business Official Name</label>
          <input 
            type="text" 
            defaultValue={state.settings.businessName}
            className="w-full bg-slate-50 border-none p-5 rounded-2xl font-black text-xl text-slate-800 focus:ring-2 ring-indigo-500 transition-all outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-8">
          <div className="space-y-3">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">Base Currency</label>
            <select className="w-full bg-slate-50 border-none p-5 rounded-2xl font-black text-lg text-slate-800 focus:ring-2 ring-indigo-500 outline-none">
              <option value="RM">RM (MYR)</option>
              <option value="SGD">SGD</option>
              <option value="USD">USD</option>
            </select>
          </div>
          <div className="space-y-3">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">App Version Control</label>
            <div className="w-full bg-slate-50 p-5 rounded-2xl font-black text-lg text-slate-400 italic">
              v2.5.0-ULTRA-SECURE
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function SecuritySettings() {
  const { state } = useApp();
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-10">
      <header>
        <h3 className="text-3xl font-black text-rose-600 tracking-tight">TERMINAL SURVEILLANCE</h3>
        <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mt-2">PIN Authorizations and access layers</p>
      </header>
      
      <div className="bg-white p-10 rounded-[40px] border-2 border-rose-100 shadow-sm space-y-8">
        <div className="bg-rose-50 border border-rose-200 p-8 rounded-3xl flex items-start gap-6">
          <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-3xl shadow-sm border border-rose-200">🛡️</div>
          <div>
            <h4 className="font-black text-rose-700 text-lg">Master Admin PIN</h4>
            <p className="text-xs font-bold text-rose-600/70 mt-1">Required for voids, refunds, withdrawals and audit overrides.</p>
            <div className="mt-6">
              <input 
                type="password" 
                defaultValue="8888"
                className="w-40 bg-white border-2 border-rose-200 p-4 rounded-xl font-black text-3xl text-center tracking-[0.5em] text-rose-600 focus:ring-4 ring-rose-100 outline-none transition-all"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4">
           {[
             { label: 'Enforce Strict Blind Audit', status: true, sub: 'Cashiers cannot see expected balance during closing.' },
             { label: 'Virtual Number Keypad ONLY', status: true, sub: 'Block all native OS keyboards to prevent data scraping.' },
             { label: 'Real-time Sync Verification', status: true, sub: 'Validate every transaction against server checksum.' },
           ].map((opt, i) => (
             <div key={i} className="flex justify-between items-center p-6 bg-slate-50 rounded-2xl border border-slate-100">
               <div>
                 <p className="font-black text-slate-800">{opt.label}</p>
                 <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">{opt.sub}</p>
               </div>
               <div className={cn(
                 "w-14 h-8 rounded-full relative transition-all cursor-pointer",
                 opt.status ? "bg-indigo-600" : "bg-slate-300"
               )}>
                 <div className={cn(
                   "absolute top-1 w-6 h-6 bg-white rounded-full transition-all",
                   opt.status ? "right-1" : "left-1"
                 )} />
               </div>
             </div>
           ))}
        </div>
      </div>
    </motion.div>
  );
}
