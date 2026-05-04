import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingCart, Bed, Receipt, TrendingUp, DollarSign, Users, Coffee, Calendar, Globe, Settings, Cpu, Fingerprint, Palette, Moon, Trash2, Archive, History, Home, LogOut, ShieldCheck, X, Clock, UserPlus, Award } from 'lucide-react';
import { cn } from './lib/utils';

// --- 這裡是接通我們之前做好的零件 ---
import { INITIAL_ITEMS } from './modules/BusinessLogic';
import { RingBtn, TabItem } from './modules/Components';
import { ShiftOverlay, PaymentOverlay, AuthOverlay, SavedOrdersOverlay, PaxModal, StaffSelectionOverlay, RoomAssignmentOverlay } from './modules/Overlays';
import { RoomGrid, CashFlowView, VIPView, CommissionView, ReceiptView, SettingsView, MenuView, AppointmentView, AccountingView, StaffView, InventoryView, MarketingView, AuditLogView, NotificationCenter, POSView, AdminDashboardView, AgentManagementView, VoucherApprovalView } from './modules/Views';
import { usePos } from './context/PosContext';
import PosPage from './pages/PosPage';
import RoomPage from './pages/RoomPage';
import { loginWithPinApi } from './services/authApi';
import { canAccessModule, canUseQuickAction, getVisibleModules } from './lib/roleAccess';
import { buildTherapistSummary } from './lib/therapistSummary';
import { canPerformAction } from './lib/actionAccess';
import { buildRoomMonitoringBoard } from './lib/roomMonitoring';
import { filterOrdersByStore, filterStaffByStore } from './lib/storeScope';
import { resolveStoreForUser } from './lib/storeAccess';
import { filterRowsByStore } from './lib/storeFacilityScope';
import { getVisiblePrimaryModules } from './lib/v3/moduleRegistry';
import { buildSummaryRail } from './lib/v3/summaryRail';
import AppShell from './layouts/v3/AppShell';
import Sidebar from './layouts/v3/Sidebar';
import SummaryRail from './layouts/v3/SummaryRail';
import Topbar from './layouts/v3/Topbar';
import OperationsHome from './views/v3/OperationsHome';
import ReportsCockpit from './views/v3/ReportsCockpit';
import ShiftConsole from './views/v3/ShiftConsole';
import CustomerWorkbench from './views/v3/CustomerWorkbench';
import {
  buildDefaultCommercialAdmin,
  buildDefaultCommercialPolicy,
  buildDefaultCommercialSubscription,
  isDefaultCommercialPin
} from './lib/commercialEntry';

const MODS = [
  { id: 'POS', name: '收銀台 (POS)', icon: <ShoppingCart size={20}/> }, 
  { id: 'ROOM', name: '房管監控 (ROOM)', icon: <Bed size={20}/> }, 
  { id: 'RESIT', name: '訂單歷史 (ORDERS)', icon: <Receipt size={20}/> }, 
  { id: 'DASHBOARD', name: '數據看板 (REPORTS)', icon: <TrendingUp size={20}/> }, 
  { id: 'CASH', name: '財務對賬 (SHIFT)', icon: <Clock size={20}/> }, 
  { id: 'CUSTOMER', name: '會員管理 (VIP)', icon: <Users size={20}/> }, 
  { id: 'MENU', name: '服務項目 (ITEMS)', icon: <Globe size={20}/> }, 
  { id: 'APPT', name: '預約排程 (APPT)', icon: <Calendar size={20}/> }, 
  { id: 'STAFF', name: '技師管理 (STAFF)', icon: <UserPlus size={20}/> },
  { id: 'COMMISSION', name: '佣金管理 (COMM)', icon: <DollarSign size={20}/> },
  { id: 'AGENTS', name: '代理管理 (AGENT)', icon: <Users size={20}/> },
  { id: 'APPROVAL', name: '審核中心 (AUTH)', icon: <ShieldCheck size={20}/> },
  { id: 'ACCOUNTING', name: '會計簿記 (ACCT)', icon: <ShieldCheck size={20}/> },
  { id: 'INVENTORY', name: '庫存管理 (STOCK)', icon: <Archive size={20}/> },
  { id: 'MARKETING', name: '促銷工具 (MARK)', icon: <TrendingUp size={20}/> },
  { id: 'NOTIFICATIONS', name: '通知中心 (NOTIF)', icon: <Globe size={20}/> },
  { id: 'LOGS', name: '審計日誌 (LOGS)', icon: <ShieldCheck size={20}/> },
  { id: 'SETTINGS', name: '系統設定 (SYSTEM)', icon: <Settings size={20}/> }
];

export default function App() {
  const { 
    currentUser, setCurrentUser, setSetupCompleted, isShiftOpen, setIsShiftOpen, 
    cart, setCart, rooms, savedOrders, setSavedOrders, orderHistory,
    paxM, setPaxM, paxF, setPaxF, isDark, setIsDark, taxRate, setTaxRate, 
    completeOrder, refundOrder, orderService, holdOrder, updateOrderStatus,
    items, setItems, staff, setStaff, customers, setCustomers,
    setRooms, shifts, currentShift, openShift, closeShift,
    selectedCustomer, setSelectedCustomer, pointsUse, setPointsUse,
    appointments, setAppointments, currentStore, stores, setStores, setCurrentStore,
    inventory, setInventory, coupons, setCoupons, notifications, setNotifications, auditLogs,
    view, setView, overlay, setOverlay, payState, setPayState, pendingOrderForAssign, setPendingOrderForAssign, busyStaffIds,
    subscriptionInfo, subscriptionPolicy, setSubscriptionInfo, setSubscriptionPolicy, schedulingDefaultView
  } = usePos();

  const [pin, setPin] = useState('');
  const [isRingOpen, setIsRingOpen] = useState(false);
  const [time, setTime] = useState(new Date());
  const [setupStoreName, setSetupStoreName] = useState('');
  const [setupAdminName, setSetupAdminName] = useState('');

  const [paxTarget, setPaxTarget] = useState<any>(null);
  const [staffTarget, setStaffTarget] = useState<any>(null);
  const [authReason, setAuthReason] = useState('');
  const [pendingAction, setPendingAction] = useState<any>(null);
  const scopedOrderHistory = useMemo(() => filterOrdersByStore(orderHistory, currentStore), [orderHistory, currentStore]);
  const scopedStaff = useMemo(() => filterStaffByStore(staff, currentStore), [staff, currentStore]);
  const scopedRooms = useMemo(() => filterRowsByStore(rooms, currentStore), [rooms, currentStore]);

  useEffect(() => { const itv = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(itv); }, []);

  const cartTotal = useMemo(() => cart.reduce((s, i) => s + i.price * i.qty, 0), [cart]);
  const totalWithTax = useMemo(() => cartTotal * (1 + taxRate), [cartTotal, taxRate]);
  
  const serviceQty = cart.filter(i => i.type === 'service').reduce((s, i) => s + i.qty, 0);
  const isPaxBalanced = (paxM + paxF === serviceQty);
  const isPosValid = cart.length > 0 && isPaxBalanced;

  const dailyTotal = useMemo(() => {
    return scopedOrderHistory
      .filter(h => h.status !== 'voided' && new Date(h.timestamp).toDateString() === new Date().toDateString())
      .reduce((s, h) => s + (h.grandTotal || 0), 0);
  }, [scopedOrderHistory, cart]);

  const activeRooms = scopedRooms.filter(r => r.status === 'OCCUPIED').length;
  const activeStaffCount = scopedStaff.length;
  const role = currentUser?.role;
  const currentStaffProfile = useMemo(() => scopedStaff.find((s: any) => s.id === currentUser?.id), [scopedStaff, currentUser]);
  const therapistSummary = useMemo(
    () => buildTherapistSummary(scopedOrderHistory, currentUser, Number(currentStaffProfile?.balance || 0)),
    [scopedOrderHistory, currentUser, currentStaffProfile]
  );
  const canOpenShift = canPerformAction(role, 'shift.open');
  const canCloseShift = canPerformAction(role, 'shift.close');
  const schedulingLandingView = schedulingDefaultView === 'STAFF'
    ? 'STAFF'
    : schedulingDefaultView === 'DASHBOARD'
      ? 'DASHBOARD'
      : 'APPT';

  const safeSetView = (nextView: string) => {
    const resolvedView = nextView === 'APPT' ? schedulingLandingView : nextView;
    if (resolvedView === 'DIRECTORY' || resolvedView === 'LOGIN') {
      setView(resolvedView);
      return;
    }
    if (!canAccessModule(role, resolvedView)) {
      alert('你的角色目前沒有這個模組的權限。');
      return;
    }
    setView(resolvedView);
  };

  const openShiftOverlay = () => {
    if (!isShiftOpen && !canOpenShift) {
      alert('你的角色不能開班。');
      return;
    }
    if (isShiftOpen && !canCloseShift) {
      alert('你的角色不能關班。');
      return;
    }
    setOverlay('SHIFT');
  };

  const requireAuth = (reason: string, action: (managerPin: string) => void) => {
    if (currentUser?.isManager) {
      action(currentUser.pin);
      return;
    }
    setAuthReason(reason);
    setPendingAction(() => action);
    setOverlay('AUTH');
  };

  const handleItemSelect = (item: any) => {
    if (!isShiftOpen) {
      if (!canOpenShift) {
        alert('你的角色不能開班，因此無法開始收銀。');
        return;
      }
      openShiftOverlay();
      return;
    }
    // Add to cart directly, then handle pax in cart UI
    const existingIdx = cart.findIndex(i => i.id === item.id);
    if (existingIdx >= 0) {
      const next = [...cart];
      next[existingIdx].qty += 1;
      setCart(next);
    } else {
      setCart(p => [...p, { ...item, qty: 1, paxM: 0, paxF: 0 }]);
    }
  };

  const handleUpdateCartPax = (idx: number, gender: 'm' | 'f', val: number) => {
    const next = [...cart];
    if (gender === 'm') next[idx].paxM = val;
    else next[idx].paxF = val;
    setCart(next);
  };

  const handleStaffConfirm = (s: any) => {
    if (busyStaffIds.includes(s.id)) {
      alert("該技師正在服務中，無法重複派單");
      return;
    }
    if (staffTarget) {
      setCart(p => [...p, { ...staffTarget, staffId: s.id, staffName: s.name }]);
      setOverlay('NONE');
      setStaffTarget(null);
      setPaxTarget(null);
    }
  };

  const filteredMods = useMemo(() => {
    const visibleIds = getVisibleModules(role, MODS.map((m) => m.id));
    return MODS.filter((m) => visibleIds.includes(m.id));
  }, [role]);
  const v3PrimaryModules = useMemo(() => getVisiblePrimaryModules(role), [role]);
  const roomBoardSummary = useMemo(
    () => buildRoomMonitoringBoard(scopedRooms as any, scopedOrderHistory as any, currentStore as any),
    [scopedRooms, scopedOrderHistory, currentStore]
  );
  const summaryRail = useMemo(
    () =>
      buildSummaryRail(view, {
        currentStore,
        currentUser,
        cart,
        selectedCustomer,
        paxM,
        paxF,
        totalWithTax,
        roomBoard: roomBoardSummary
      }),
    [view, currentStore, currentUser, cart, selectedCustomer, paxM, paxF, totalWithTax, roomBoardSummary]
  );

  useEffect(() => {
    if (!currentUser) return;
    if (view === 'DIRECTORY' || view === 'LOGIN') return;
    if (!canAccessModule(role, view)) {
      setView('DIRECTORY');
    }
  }, [currentUser, role, view, setView]);

  if (view === 'SETUP') return (
    <div className={cn("h-[100dvh] w-full flex flex-col items-center justify-center p-6", isDark ? "bg-zinc-950 text-white" : "bg-slate-50 text-slate-800")}>
      <div className={cn("w-full max-w-md rounded-[2rem] border p-6 shadow-2xl", isDark ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-100")}>
        <h1 className="text-2xl font-black tracking-tight mb-2">商用初始化</h1>
        <p className="text-sm opacity-60 mb-6">完成首次设置后，使用 PIN `2166` 登录默认高级管理员账号。</p>
        <div className="space-y-4">
          <input
            value={setupStoreName}
            onChange={(e) => setSetupStoreName(e.target.value)}
            placeholder="商家 / 门店名称"
            className={cn("w-full rounded-2xl border px-4 py-3 outline-none", isDark ? "bg-zinc-950 border-zinc-700" : "bg-white border-slate-200")}
          />
          <input
            value={setupAdminName}
            onChange={(e) => setSetupAdminName(e.target.value)}
            placeholder="管理员显示名称"
            className={cn("w-full rounded-2xl border px-4 py-3 outline-none", isDark ? "bg-zinc-950 border-zinc-700" : "bg-white border-slate-200")}
          />
          <button
            onClick={() => {
              if (setupStoreName.trim()) {
                setStores((prev: any[]) =>
                  prev.map((store: any, index: number) =>
                    index === 0 ? { ...store, name: setupStoreName.trim() } : store
                  )
                );
                setCurrentStore(currentStore ? { ...currentStore, name: setupStoreName.trim() } : currentStore);
              }
              if (setupAdminName.trim()) {
                localStorage.setItem('commercialAdminName', setupAdminName.trim());
              }
              setSetupCompleted(true);
              setSubscriptionInfo(buildDefaultCommercialSubscription());
              setSubscriptionPolicy(buildDefaultCommercialPolicy());
              setCurrentUser(null);
              setPin('');
              setView('LOGIN');
            }}
            className="w-full rounded-2xl bg-slate-900 text-white py-3 font-black"
          >
            完成初始化
          </button>
        </div>
      </div>
    </div>
  );

  if (view === 'LOGIN') return (
    <div className={cn("h-[100dvh] w-full flex flex-col items-center justify-center p-6", isDark?"bg-zinc-950 text-white":"bg-slate-50 text-slate-800")}>
      <motion.div initial={{scale:0.9, opacity:0}} animate={{scale:1, opacity:1}} className="flex flex-col items-center">
        <div className={cn("w-20 h-20 rounded-[2.2rem] flex items-center justify-center mb-10 shadow-2xl border", isDark?"bg-zinc-900 border-zinc-800":"bg-white border-slate-100")}>
          <Fingerprint className={isDark?"text-emerald-400":"text-violet-500"} size={42} />
        </div>
        <div className="grid grid-cols-3 gap-6">
          {[1,2,3,4,5,6,7,8,9,'C',0,'⌫'].map((n, i) => (
            <button key={i} onClick={() => { 
                if(n==='⌫') setPin(p=>p.slice(0,-1)); 
                else if(n==='C') setPin(''); 
                else if(typeof n==='number'){ 
                  if(pin.length<3) setPin(p=>p+n); 
                  else {
                    const nextPin = `${pin}${n}`;
                    void (async () => {
                      if (isDefaultCommercialPin(nextPin)) {
                        const user = buildDefaultCommercialAdmin(
                          localStorage.getItem('commercialAdminName') || setupAdminName
                        );
                        setCurrentUser(user as any);
                        setSubscriptionInfo(buildDefaultCommercialSubscription());
                        setSubscriptionPolicy(buildDefaultCommercialPolicy());
                        setView('DIRECTORY');
                        setPin('');
                        return;
                      }
                      try {
                        const resp = await loginWithPinApi(nextPin);
                        if(resp?.success && resp.data){
                          setCurrentUser(resp.data);
                          const resolvedStore = resolveStoreForUser(resp.data, stores, currentStore);
                          if (resolvedStore) setCurrentStore(resolvedStore);
                          setView('DIRECTORY');
                        } else {
                          setPin('');
                          alert("PIN 錯誤");
                        }
                      } catch {
                        setPin('');
                        alert("PIN 錯誤");
                      }
                    })();
                  } 
                } 
              }} className={cn("w-16 h-16 rounded-full text-2xl font-light border transition-all active:bg-slate-100 shadow-sm", isDark?"bg-zinc-900 border-zinc-800":"bg-white border-slate-100")}>{n}</button>
          ))}
        </div>
      </motion.div>
    </div>
  );

  return (
    <div className={cn("h-[100dvh] w-full flex flex-col overflow-hidden relative", isDark?"bg-zinc-950 text-white":"bg-slate-50 text-slate-800")}>
      <AnimatePresence>{isRingOpen && <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={()=>setIsRingOpen(false)} className="absolute inset-0 z-30 bg-black/50 backdrop-blur-sm" />}</AnimatePresence>
      <AppShell
        sidebar={<Sidebar modules={v3PrimaryModules} activeView={view} onSelect={safeSetView} storeName={currentStore?.name} role={currentUser?.role} />}
        topbar={<Topbar currentTime={time.toLocaleTimeString()} storeName={currentStore?.name} role={currentUser?.role} userName={currentUser?.name} isShiftOpen={isShiftOpen} notificationsCount={notifications.length} />}
        rail={<SummaryRail rail={summaryRail} />}
      >
        <AnimatePresence mode="wait">
          {view === 'DIRECTORY' ? (
            <motion.div key="dir" initial={{opacity:0, y:20}} animate={{opacity:1, y:0}} exit={{opacity:0, y:-20}}>
              <OperationsHome onOpenModule={safeSetView} />
            </motion.div>
          ) : view === 'POS' ? (
            <PosPage />
          ) : view === 'ROOM' ? ( 
            <RoomPage />
          ) 
            : view === 'RESIT' ? (
              <ReceiptView
                history={orderHistory}
                onRefund={(id: string) => requireAuth("操作退款 (REFUND)", (mgrPin: string) => refundOrder(id, mgrPin))}
              />
            )
            : view === 'CASH' ? ( <ShiftConsole /> )
            : view === 'CUSTOMER' ? ( <CustomerWorkbench /> )
            : view === 'DASHBOARD' ? ( <ReportsCockpit /> ) 
            : view === 'REPORTS' ? ( <ReportsCockpit /> ) 
            : view === 'COMMISSION' ? ( <CommissionView orderHistory={orderHistory} staff={staff} /> )
            : view === 'AGENTS' ? ( <AgentManagementView customers={customers} setCustomers={setCustomers} /> )
            : view === 'APPROVAL' ? ( <VoucherApprovalView /> )
            : view === 'STAFF' ? ( <StaffView staff={staff} setStaff={setStaff} /> )
            : view === 'MENU' ? ( <MenuView items={items} setItems={setItems} /> )
            : view === 'APPT' ? ( <AppointmentView appointments={appointments} setAppointments={setAppointments} customers={customers} /> )
            : view === 'ACCOUNTING' ? ( <AccountingView /> )
            : view === 'INVENTORY' ? ( <InventoryView inventory={inventory} setInventory={setInventory} /> )
            : view === 'MARKETING' ? ( <MarketingView coupons={coupons} setCoupons={setCoupons} /> )
            : view === 'NOTIFICATIONS' ? ( <NotificationCenter notifications={notifications} setNotifications={setNotifications} /> )
            : view === 'LOGS' ? ( <AuditLogView logs={auditLogs} /> )
            : view === 'SETTINGS' ? (
              <div className="p-5 flex flex-col gap-6">
                <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
                  <h2 className="text-xl font-black mb-6 flex items-center gap-2">⚙️ 全部模組 (ALL MODULES)</h2>
                  <div className="grid grid-cols-4 gap-4">
                    {MODS.map(m => (
                      <button key={m.id} onClick={()=>safeSetView(m.id)} className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl hover:bg-slate-50 transition-all active:scale-90 border border-transparent hover:border-slate-100">
                        <div className="text-2xl">{m.icon}</div>
                        <span className="text-[10px] font-black uppercase tracking-widest">{m.name.split(' ')[0]}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <SettingsView taxRate={taxRate} setTaxRate={setTaxRate} items={items} setItems={setItems} staff={staff} setStaff={setStaff} />
              </div>
            )
            : ( <div className="h-full flex flex-col items-center justify-center opacity-30 grayscale"><Cpu size={64} className="mb-4 animate-spin-slow"/><h2 className="text-xl font-black uppercase tracking-widest">{view} MODULE</h2><button onClick={()=>setView('DIRECTORY')} className="mt-6 px-8 py-3 bg-violet-600 text-white rounded-full font-black text-xs">返回主控台</button></div> )}
        </AnimatePresence>
        <footer className="xl:hidden mt-6 h-24 border-t flex justify-between items-center px-2 sm:px-6 z-40 pb-5 shadow-2xl bg-white/90 backdrop-blur-xl rounded-[2rem]">
        <TabItem icon={<Receipt />} label="訂單" active={view === 'RESIT'} onClick={() => safeSetView('RESIT')} isDark={isDark} />
        
        
        <div className="relative flex items-center justify-center z-50 mx-2">
          <AnimatePresence>{isRingOpen && (
            <>
              {canUseQuickAction(role, 'POS') && <RingBtn icon="🛍️" label="開單" x={-105} y={-25} isDark={isDark} onClick={()=>{setIsRingOpen(false); safeSetView('POS');}} />}
              {canUseQuickAction(role, 'ROOM') && <RingBtn icon="🛌" label="房態" x={-70} y={-85} isDark={isDark} onClick={()=>{setIsRingOpen(false); safeSetView('ROOM');}} />}
              {canUseQuickAction(role, 'COMMISSION') && <RingBtn icon="💰" label="佣金" x={0} y={-110} isDark={isDark} onClick={()=>{setIsRingOpen(false); safeSetView('COMMISSION');}} />}
              {canUseQuickAction(role, 'MENU') && <RingBtn icon="☕" label="加項" x={70} y={-85} isDark={isDark} onClick={()=>{setIsRingOpen(false); safeSetView('MENU');}} />}
              {canUseQuickAction(role, 'ACCOUNTING') && <RingBtn icon="📕" label="開銷" x={105} y={-25} isDark={isDark} onClick={()=>{setIsRingOpen(false); safeSetView('ACCOUNTING');}} />}
            </>
          )}</AnimatePresence>
          <button onClick={()=>setIsRingOpen(!isRingOpen)} className={cn("w-15 h-15 rounded-full flex items-center justify-center -mt-12 border-[5px] shadow-2xl z-50 transition-all", isRingOpen?"bg-rose-500 border-white text-white rotate-[135deg]":"bg-slate-900 border-slate-50 text-white")}><Cpu size={26}/></button>
        </div>

        <TabItem icon={<Users />} label="會員" active={view === 'CUSTOMER'} onClick={() => safeSetView('CUSTOMER')} isDark={isDark} />
        <TabItem icon={<Settings />} label={canAccessModule(role, 'SETTINGS') ? "設置" : "主控"} active={view === 'DIRECTORY' || view === 'SETTINGS'} onClick={() => canAccessModule(role, 'SETTINGS') ? safeSetView('SETTINGS') : setView('DIRECTORY')} isDark={isDark} />
        </footer>
      </AppShell>

      {/* 所有彈窗零件 */}
      <ShiftOverlay 
        isOpen={overlay === 'SHIFT'} 
        isShiftOpen={isShiftOpen} 
        currentShift={currentShift}
        onConfirm={(cash:number, remark?: string) => { 
          if(isShiftOpen) {
            if (!canCloseShift) {
              alert('你的角色不能關班。');
              return;
            }
            const didStartClose = closeShift(cash, remark);
            if (!didStartClose) {
              return;
            }
          } else {
            if (!canOpenShift) {
              alert('你的角色不能開班。');
              return;
            }
            openShift(cash);
          }
          setOverlay('NONE'); 
        }} 
        onCancel={() => setOverlay('NONE')} 
      />
      <PaymentOverlay 
        isOpen={overlay === 'PAYMENT'} 
        state={payState} 
        order={pendingOrderForAssign}
        customers={customers}
        onAddLine={(m:any,a:any)=>setPayState(p=>({...p, paid:p.paid+a, balance:Math.max(0, p.total-(p.paid+a)), lines:[...p.lines,{method:m,amt:a}]}))} 
        onFinish={(manualComms: any)=>{
          completeOrder(payState, pendingOrderForAssign?.id, manualComms);
          setOverlay('NONE');
          setView('DIRECTORY');
          setPendingOrderForAssign(null);
        }} 
        onClose={()=>{setOverlay('NONE'); setPendingOrderForAssign(null);}} 
      />
      <AuthOverlay
        isOpen={overlay === 'AUTH'}
        reason={authReason}
        onVerify={(val: string) => {
          void (async () => {
            try {
              const resp = await loginWithPinApi(val);
              const u = resp?.data;
              if (resp?.success && u?.isManager) {
                setOverlay('NONE');
                pendingAction(val);
              } else {
                alert('PIN錯誤');
              }
            } catch {
              alert('PIN錯誤');
            }
          })();
        }}
        onCancel={() => setOverlay('NONE')}
      />
      <SavedOrdersOverlay isOpen={overlay === 'SAVED'} orders={savedOrders} onSelect={(o:any, i:number)=>{setCart(o.items); setSavedOrders(prev=>prev.filter((_,idx)=>idx!==i)); setOverlay('NONE'); safeSetView('POS');}} onClose={()=>setOverlay('NONE')} />
      <StaffSelectionOverlay isOpen={overlay === 'STAFF_SELECT'} staff={staff} busyStaffIds={busyStaffIds} onSelect={handleStaffConfirm} onCancel={() => setOverlay('NONE')} />
      <RoomAssignmentOverlay 
        isOpen={overlay === 'ROOM_ASSIGN'} 
        order={pendingOrderForAssign}
        rooms={scopedRooms}
        staff={scopedStaff}
        busyStaffIds={busyStaffIds}
        onCancel={() => setOverlay('NONE')}
        onConfirm={(roomId: string, assignments: any) => {
          if(!pendingOrderForAssign) return;
          updateOrderStatus(pendingOrderForAssign.id, 'in_progress', {
            roomId,
            staffAssignments: assignments
          });
          setOverlay('NONE');
          setPendingOrderForAssign(null);
        }}
      />
    </div>
  );
}
