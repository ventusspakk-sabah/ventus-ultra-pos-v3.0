
import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bed, Users, TrendingUp, DollarSign, Plus, Minus, Search, Filter, ChevronRight, Clock, Star, Calendar, Receipt, Globe, Settings, UserPlus, CheckCircle2, Trash2, ShieldCheck, Home, User, Award, Wallet, FileText, Camera, Tags, Lock, Shield, Briefcase, History, ShoppingCart, X } from 'lucide-react';
import { cn, formatCurrency } from '../lib/utils';
import { INITIAL_ITEMS } from './BusinessLogic';
import { VirtualKeypad } from './Components';
import { usePos } from '../context/PosContext';
import { requestPrintReceipt } from '../services/printApi';
import { saveCustomer } from '../services/customerApi';
import { activateSubscription, startTrialSubscriptionApi } from '../services/subscriptionApi';
import { fetchEinvoicePreview, fetchTaxSummary } from '../services/taxApi';
import { getSubscriptionBadge, getSubscriptionLimitsCopy } from '../lib/subscriptionUi';
import { createMerchantStoreApi, saveMerchantEmployeeApi } from '../services/identityApi';
import { filterCommissionStaffByRole, filterOrderHistoryByRole } from '../lib/roleDataAccess';
import { canPerformAction } from '../lib/actionAccess';
import { downloadReceiptsCsv, downloadSalesSummaryPdf } from '../services/reportApi';
import { filterOrdersByStore, filterStaffByStore } from '../lib/storeScope';
import { canSwitchStore, resolveStaffStoreAssignment } from '../lib/storeAccess';
import { canManageHeadOfficeSettings, getVisibleSettingsTabs } from '../lib/settingsAccess';
import { filterRowsByStore } from '../lib/storeFacilityScope';
import { appointmentToPendingOrder } from '../lib/appointmentMappers';
import { canAssignAppointmentToStaff, getDefaultDutyStatus } from '../lib/dutyStatus';
import { buildManagerSchedulingBoard } from '../lib/managerSchedulingBoard';
import { buildMoneyFlowTimeline, createMoneyFlowRecord } from '../lib/paymentTracking';
import { buildHeadcountDisplay } from '../lib/headcountDisplay';
import { buildOwnerBusinessHome } from '../lib/ownerBusinessHome';
import { buildReceiptSummary, getReceiptStatusMeta } from '../lib/receiptSummary';
import { buildStoreKpiHome } from '../lib/storeKpiHome';
import { createDefaultRoomsForStore } from '../lib/roomConfig';
import { findAppointmentConflicts, findReplacementTherapists } from '../lib/schedulingConflict';
import { buildInventoryAdjustmentDetails } from '../lib/inventoryLog';
import { applyInventoryOperation } from '../lib/inventoryOperation';
import {
  applyCountedQuantity,
  createStocktakeDraft,
  finalizeStocktake
} from '../lib/stocktake';
import {
  applyPurchaseReceipt,
  createPurchaseOrder,
  createSupplier
} from '../lib/purchaseReceiving';
import { buildRestockAlerts, createRestockPurchaseDraft } from '../lib/restockAlert';
import {
  buildInventoryMovement,
  filterInventoryMovementsByStore,
  isInventoryMovementNoteValid
} from '../lib/inventoryMovement';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell, PieChart, Pie } from 'recharts';
import { validateHeadcount } from '../lib/validateHeadcount';
import { getActionErrorCopy, getEmptyStateCopy, getVerificationStatusCopy } from '../lib/uiCopy';
import { buildTherapistSummary } from '../lib/therapistSummary';
import { getTherapistAssignedRoom, getTherapistServiceQueue } from '../lib/therapistWorkspace';

export const ReceiptView = ({ history, onRefund }: any) => {
  const { currentUser, currentStore } = usePos();
  const storeScopedHistory = filterOrdersByStore(history, currentStore);
  const scopedHistory = filterOrderHistoryByRole(storeScopedHistory, currentUser);
  const receiptSummary = buildReceiptSummary(scopedHistory);
  return (
  <div className="p-5 flex flex-col h-full bg-slate-50 pb-32">
    <div className="flex items-center justify-between mb-6 px-2">
       <h1 className="text-xl font-black">今日訂單 (HISTORY)</h1>
       <div className="text-[8px] font-black opacity-30 uppercase tracking-widest">{new Date().toLocaleDateString()}</div>
    </div>

    <div className="flex-1 overflow-y-auto space-y-4">
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="p-4 bg-white rounded-2xl border border-slate-100">
          <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">今日單據</div>
          <div className="text-2xl font-black text-slate-900">{receiptSummary.total}</div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-slate-100">
          <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">已收款</div>
          <div className="text-2xl font-black text-emerald-600">{receiptSummary.paid}</div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-slate-100">
          <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">待收款 / 服務中</div>
          <div className="text-2xl font-black text-amber-600">{receiptSummary.unpaid}</div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-slate-100">
          <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">已退款</div>
          <div className="text-2xl font-black text-rose-600">{receiptSummary.voided}</div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-slate-100 xl:col-span-1 col-span-2">
          <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">今日營收</div>
          <div className="text-2xl font-black text-violet-600">RM {receiptSummary.revenue.toFixed(2)}</div>
        </div>
      </div>

      {scopedHistory.length === 0 ? (
        <div className="h-64 flex flex-col items-center justify-center text-slate-300 gap-4">
          <Receipt size={64} className="opacity-10"/>
          <p className="font-bold text-xs uppercase tracking-widest italic">{currentUser?.role === 'Therapist' ? '目前沒有你的服務單據紀錄' : '目前沒有可顯示的單據紀錄'}</p>
        </div>
      ) : (
        scopedHistory.map((h: any) => (
          (() => {
            const statusMeta = getReceiptStatusMeta(h.status);
            return (
          <div key={h.id} className="p-6 bg-white rounded-[2.5rem] shadow-sm border border-slate-100 space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <div className="text-[10px] font-black font-mono text-violet-500 mb-1">{h.id}</div>
                <div className="text-xs font-black">{new Date(h.timestamp).toLocaleTimeString()}</div>
                <div className="text-[9px] font-bold text-slate-400 mt-1 uppercase">經手: {h.staff}</div>
                <div className="text-[9px] font-bold text-slate-400 mt-1 uppercase">分店: {currentStore?.name || '未選擇'}</div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-black font-mono tracking-tighter text-slate-900">RM {(h.grandTotal || 0).toFixed(2)}</div>
                <div className={cn("inline-block mt-2 px-3 py-1 rounded-full text-[8px] font-black uppercase", statusMeta.className)}>
                  {statusMeta.label}
                </div>
              </div>
            </div>

            <div className="space-y-1 pt-3 border-t">
               <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">服務內容</div>
               {h.items.map((item: any, idx: number) => (
                 <div key={idx} className="flex justify-between text-[10px] font-bold">
                    <span className="text-slate-400">{item.name} × {item.qty}</span>
                    <span className="font-mono">RM {(item.price * item.qty).toFixed(2)}</span>
                 </div>
               ))}
               {(h.pointsDiscount || 0) > 0 && (
                 <div className="flex justify-between text-[10px] font-bold text-emerald-500 italic mt-1">
                    <span>積分抵扣</span>
                    <span>-RM {(h.pointsDiscount || 0).toFixed(2)}</span>
                 </div>
               )}
            </div>

            <div className="flex gap-2 pt-2">
              {h.status !== 'voided' && currentUser?.isManager && (
                <button 
                  onClick={() => onRefund(h.id)} 
                  className="flex-1 py-4 bg-rose-50 text-rose-600 rounded-2xl font-black text-[9px] uppercase tracking-widest hover:bg-rose-500 hover:text-white transition-all border border-rose-100"
                >
                  作廢退款 (REFUND)
                </button>
              )}
              <button 
                onClick={() => {
                  const rid = (h as any).receiptId;
                  if (rid && currentUser?.pin) {
                    void requestPrintReceipt(rid, 'cloud', currentUser.pin).catch(() => {});
                  }
                  // v1：用瀏覽器列印（雲/網口列印會在 Android 版透過原生列印或雲端列印服務接入）
                  const lines = (h.items || [])
                    .map((it: any) => `${it.name} x${it.qty} = RM ${(it.price * it.qty).toFixed(2)}`)
                    .join('\\n');
                  const txt =
                    `RECEIPT ${h.id}\\n` +
                    `TIME ${new Date(h.timestamp).toLocaleString()}\\n` +
                    `STAFF ${h.staff || ''}\\n\\n` +
                    `${lines}\\n\\n` +
                    `TOTAL RM ${(h.grandTotal || 0).toFixed(2)}\\n`;

                  const w = window.open('', '_blank');
                  if (!w) return alert('無法開啟列印視窗，請允許彈出視窗');
                  w.document.write(
                    `<pre style="font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace; white-space: pre-wrap; padding: 24px; line-height: 1.4;">${txt.replace(
                      /</g,
                      '&lt;'
                    )}</pre>`
                  );
                  w.document.close();
                  w.focus();
                  w.print();
                }}
                className="w-12 h-12 bg-slate-100 text-slate-500 rounded-2xl flex items-center justify-center hover:bg-slate-800 hover:text-white transition-all shadow-sm"
                title="REPRINT"
              >
                <Receipt size={18}/>
              </button>
              <button 
                onClick={() => {
                  const lines = (h.items || [])
                    .map((it: any) => `${it.name} x${it.qty} = RM ${(it.price * it.qty).toFixed(2)}`)
                    .join('\\n');
                  const txt =
                    `【Ventus Receipt】\\n` +
                    `No: ${h.id}\\n` +
                    `Time: ${new Date(h.timestamp).toLocaleString()}\\n` +
                    `Total: RM ${(h.grandTotal || 0).toFixed(2)}\\n\\n` +
                    `${lines}`;
                  window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank');
                }}
                className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center hover:bg-emerald-500 hover:text-white transition-all shadow-sm border border-emerald-100"
                title="WhatsApp"
              >
                <Globe size={18}/>
              </button>
              <button 
                onClick={() => {
                  const subject = `Ventus Receipt ${h.id}`;
                  const lines = (h.items || [])
                    .map((it: any) => `${it.name} x${it.qty} = RM ${(it.price * it.qty).toFixed(2)}`)
                    .join('\\n');
                  const body =
                    `Receipt No: ${h.id}\\n` +
                    `Time: ${new Date(h.timestamp).toLocaleString()}\\n` +
                    `Staff: ${h.staff || ''}\\n\\n` +
                    `${lines}\\n\\n` +
                    `Total: RM ${(h.grandTotal || 0).toFixed(2)}\\n`;
                  window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
                }}
                className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center hover:bg-blue-500 hover:text-white transition-all shadow-sm border border-blue-100"
                title="Email"
              >
                <FileText size={18}/>
              </button>
            </div>
          </div>
            );
          })()
        ))
      )}
    </div>
  </div>
  );
};

export const MenuView = ({ items, setItems }: any) => {
  const [showAdd, setShowAdd] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);

  const deleteItem = (id: string) => {
    if (confirm('確定刪除此項目嗎？')) {
      setItems((p: any) => p.filter((i: any) => i.id !== id));
    }
  };

  return (
    <div className="p-5 flex flex-col h-full bg-slate-50 pb-32">
      <div className="flex items-center justify-between mb-8 px-2">
        <h1 className="text-xl font-black">服務項目 (ITEMS)</h1>
        <button onClick={() => { setEditingItem({ name: '', price: '', cat: '推薦', gender: 'F', isHeadcount: true, duration: 60, requiredSkills: [] }); setShowAdd(true); }} className="p-4 bg-slate-900 text-white rounded-2xl shadow-xl active:scale-95 transition-all"><Plus size={20}/></button>
      </div>

      <div className="bg-white rounded-[3rem] border border-slate-100 overflow-hidden shadow-sm flex-1">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100">
               <th className="px-8 py-5 text-[9px] font-black uppercase tracking-widest text-slate-400">服務詳情 (SERVICE)</th>
               <th className="px-8 py-5 text-[9px] font-black uppercase tracking-widest text-slate-400">價格 (PRICE)</th>
               <th className="px-8 py-5 text-[9px] font-black uppercase tracking-widest text-slate-400">特性 (TAGS)</th>
               <th className="px-8 py-5 text-[9px] font-black uppercase tracking-widest text-slate-400">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {items.map((item: any) => (
              <tr key={item.id} className="hover:bg-slate-50/50 transition-all">
                <td className="px-8 py-5">
                   <div className="font-black text-sm text-slate-800">{item.name}</div>
                   <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">{item.cat} · {item.duration} MINS</div>
                </td>
                <td className="px-8 py-5 font-black text-sm text-violet-600 font-mono">RM {(parseFloat(item.price as string) || 0).toFixed(2)}</td>
                <td className="px-8 py-5">
                   <div className="flex gap-2">
                      {item.isHeadcount && <span className="px-2 py-0.5 bg-blue-50 text-blue-600 rounded text-[7px] font-black uppercase tracking-widest">計人頭</span>}
                      <span className="px-2 py-0.5 bg-rose-50 text-rose-600 rounded text-[7px] font-black uppercase tracking-widest">{item.gender === 'F' ? '女性專屬' : '綜合性別'}</span>
                   </div>
                </td>
                <td className="px-8 py-5">
                   <div className="flex items-center gap-4">
                      <button onClick={() => { setEditingItem(item); setShowAdd(true); }} className="text-[9px] font-black text-violet-600 uppercase tracking-widest underline">編輯</button>
                      <button onClick={() => deleteItem(item.id)} className="text-rose-400 hover:text-rose-600"><Trash2 size={16}/></button>
                   </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <AnimatePresence>
        {showAdd && (
          <div className="fixed inset-0 z-[200] flex items-center justify-end p-6 bg-slate-900/40 backdrop-blur-md">
            <motion.div initial={{ x: 300, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="bg-white rounded-[3rem] h-full w-full max-w-sm p-10 flex flex-col shadow-2xl">
              <h2 className="text-2xl font-black mb-8 px-2">服務項目設定</h2>
              <div className="flex-1 overflow-y-auto px-2 space-y-6">
                <div>
                  <label className="text-[9px] font-black uppercase tracking-widest opacity-30 mb-2 block">項目名稱</label>
                  <input type="text" value={editingItem.name} onChange={e => setEditingItem({...editingItem, name: e.target.value})} className="w-full bg-slate-50 p-4 rounded-2xl outline-none font-bold text-sm" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[9px] font-black uppercase tracking-widest opacity-30 mb-2 block">單價 (RM)</label>
                    <input type="number" value={editingItem.price} onChange={e => setEditingItem({...editingItem, price: e.target.value})} className="w-full bg-slate-50 p-4 rounded-2xl outline-none font-bold font-mono" />
                  </div>
                  <div>
                    <label className="text-[9px] font-black uppercase tracking-widest opacity-30 mb-2 block">時長 (MINS)</label>
                    <input type="number" value={editingItem.duration} onChange={e => setEditingItem({...editingItem, duration: parseInt(e.target.value)})} className="w-full bg-slate-50 p-4 rounded-2xl outline-none font-bold" />
                  </div>
                </div>
                <div>
                  <label className="text-[9px] font-black uppercase tracking-widest opacity-30 mb-2 block">技術參數 (FLAGS)</label>
                  <div className="grid grid-cols-2 gap-3 text-[10px] font-black">
                    <button onClick={()=>setEditingItem({...editingItem, isHeadcount: !editingItem.isHeadcount})} className={cn("p-4 rounded-2xl border-2 transition-all", editingItem.isHeadcount ? "bg-slate-900 border-slate-900 text-white" : "bg-white border-slate-100 text-slate-400")}>計人頭項目</button>
                    <button onClick={()=>setEditingItem({...editingItem, gender: editingItem.gender==='F'?'M':'F'})} className={cn("p-4 rounded-2xl border-2 transition-all", editingItem.gender==='F' ? "bg-rose-50 border-rose-200 text-rose-600" : "bg-white border-slate-100 text-slate-400")}>{editingItem.gender === 'F' ? '女性專屬' : '綜合性別'}</button>
                  </div>
                </div>
                <div>
                  <label className="text-[9px] font-black uppercase tracking-widest opacity-30 mb-2 block">分類 (CATEGORY)</label>
                  <select value={editingItem.cat} onChange={e => setEditingItem({...editingItem, cat: e.target.value})} className="w-full bg-slate-50 p-4 rounded-2xl outline-none font-black text-xs">
                    <option value="身體按摩">身體按摩</option>
                    <option value="足部護理">足部護理</option>
                    <option value="美容護理">美容護理</option>
                    <option value="零售">零售</option>
                  </select>
                </div>

                <div>
                  <label className="text-[9px] font-black uppercase tracking-widest opacity-30 mb-2 block">所需技能 (REQUIRED SKILLS)</label>
                  <div className="flex flex-wrap gap-2 p-4 bg-slate-50 rounded-2xl min-h-[80px]">
                    {['泰式按摩', '精油理疗', '足底反射', '头部理疗', '美容护理'].map(skill => (
                      <button 
                        key={skill}
                        type="button"
                        onClick={() => {
                          const current = editingItem.requiredSkills || [];
                          setEditingItem({
                            ...editingItem,
                            requiredSkills: current.includes(skill) ? current.filter((s:any)=>s!==skill) : [...current, skill]
                          });
                        }}
                        className={cn(
                          "px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all",
                          (editingItem.requiredSkills || []).includes(skill) ? "bg-violet-600 text-white shadow-sm" : "bg-white text-slate-400 border border-slate-100"
                        )}
                      >
                        {skill}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <label className="text-[9px] font-black uppercase tracking-widest opacity-30 mb-2 block">技師佣金規則 (STAFF COMMISSION)</label>
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    <button onClick={() => setEditingItem({...editingItem, commissionType: 'FIXED'})} className={cn("p-4 rounded-xl font-black text-[9px] tracking-widest uppercase transition-all", editingItem.commissionType !== 'PERCENT' ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-400")}>固定金額 RM</button>
                    <button onClick={() => setEditingItem({...editingItem, commissionType: 'PERCENT'})} className={cn("p-4 rounded-xl font-black text-[9px] tracking-widest uppercase transition-all", editingItem.commissionType === 'PERCENT' ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-400")}>百分比 %</button>
                  </div>
                  <input type="number" placeholder="佣金数值" value={editingItem.commissionValue} onChange={e => setEditingItem({...editingItem, commissionValue: parseFloat(e.target.value)})} className="w-full bg-slate-50 p-4 rounded-2xl outline-none font-bold" />
                </div>

                <div className="pt-4 border-t border-slate-100">
                   <div className="flex justify-between items-center mb-3">
                      <label className="text-[9px] font-black uppercase tracking-widest opacity-30 block">外部佣金角色 (AGENT/COMPANY)</label>
                      <button onClick={() => setEditingItem({...editingItem, externalRoles: [...(editingItem.externalRoles || []), { role: 'AGENT', type: 'PERCENT', value: 10 }]})} className="text-[9px] font-black text-violet-600 uppercase tracking-widest">+ 新增</button>
                   </div>
                   <div className="space-y-3">
                      {(editingItem.externalRoles || []).map((ext: any, idx: number) => (
                        <div key={idx} className="p-4 bg-slate-50 rounded-2xl space-y-3 border border-slate-100">
                           <div className="flex justify-between gap-2">
                              <select value={ext.role} onChange={e => {
                                 const next = [...editingItem.externalRoles];
                                 next[idx].role = e.target.value;
                                 setEditingItem({...editingItem, externalRoles: next});
                              }} className="flex-1 bg-white p-2 rounded-lg text-[9px] font-black uppercase outline-none">
                                 <option value="AGENT">AGENT</option>
                                 <option value="GUIDE">導遊 (GUIDE)</option>
                                 <option value="COMPANY">公司 (COMPANY)</option>
                              </select>
                              <button onClick={() => setEditingItem({...editingItem, externalRoles: editingItem.externalRoles.filter((_:any, i:number)=>i!==idx)})} className="text-rose-400"><Trash2 size={14}/></button>
                           </div>
                           <div className="grid grid-cols-2 gap-2">
                              <input type="number" placeholder="數值" value={ext.value} onChange={e => {
                                 const next = [...editingItem.externalRoles];
                                 next[idx].value = parseFloat(e.target.value);
                                 setEditingItem({...editingItem, externalRoles: next});
                              }} className="w-full bg-white p-2 rounded-lg outline-none font-bold text-xs" />
                              <select value={ext.type} onChange={e => {
                                 const next = [...editingItem.externalRoles];
                                 next[idx].type = e.target.value;
                                 setEditingItem({...editingItem, externalRoles: next});
                              }} className="w-full bg-white p-2 rounded-lg text-[9px] font-black uppercase outline-none">
                                 <option value="FIXED">RM</option>
                                 <option value="PERCENT">%</option>
                              </select>
                           </div>
                        </div>
                      ))}
                   </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 mt-8 px-2">
                <button onClick={() => setShowAdd(false)} className="py-5 bg-slate-100 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500">取消</button>
                <button onClick={() => {
                  if (editingItem.id) {
                    setItems((p: any) => p.map((i: any) => i.id === editingItem.id ? editingItem : i));
                  } else {
                    setItems((p: any) => [...p, { ...editingItem, id: Date.now().toString(), price: parseFloat(editingItem.price) }]);
                  }
                  setShowAdd(false);
                }} className="py-5 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest">確認更新</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const AppointmentView = ({ appointments, setAppointments, customers }: any) => {
  const { setOrderHistory, currentStore, currentUser, staff, orderHistory } = usePos() as any;
  const scopedAppointments = filterRowsByStore(appointments, currentStore);
  const scopedOrderHistory = filterOrdersByStore(orderHistory, currentStore);
  const assignableStaff = filterStaffByStore(staff, currentStore).filter((member: any) =>
    canAssignAppointmentToStaff(member, currentStore?.id)
  );
  const appointmentSummary = {
    total: scopedAppointments.length,
    unassigned: scopedAppointments.filter((row: any) => !row.assignedStaffId).length,
    conflicted: scopedAppointments.filter((row: any) => Array.isArray(row.conflicts) && row.conflicts.length > 0).length,
    pending: scopedAppointments.filter((row: any) => row.status !== 'completed').length
  };

  const handleAccept = (appt: any) => {
    const conflicts = appt.assignedStaffId
      ? findAppointmentConflicts(
          {
            ...appt,
            store_id: appt.store_id || currentStore?.id
          },
          scopedAppointments,
          scopedOrderHistory
        )
      : [];

    if (conflicts.length > 0) {
      alert(getActionErrorCopy('THERAPIST_CONFLICT'));
      return;
    }

    const newOrder = {
      ...appointmentToPendingOrder(appt),
      assignedStaff: appt.assignedStaffId
        ? [{ staffId: appt.assignedStaffId, name: appt.assignedStaffName }]
        : []
    };
    setOrderHistory((prev: any) => [newOrder, ...prev]);
    setAppointments((prev: any) => prev.filter((a: any) => a.id !== appt.id));
    alert("預約已成功轉為待處理訂單。請前往房管監控分配技師。");
  };

  return (
    <div className="p-5 flex flex-col h-full bg-slate-50 pb-32">
      <div className="flex items-center justify-between mb-8 px-2">
        <h1 className="text-xl font-black">預約排程 (APPT)</h1>
        <div className="flex bg-slate-200/50 p-1 rounded-xl">
           <button className="px-5 py-2 bg-white rounded-lg text-[10px] font-black tracking-widest shadow-sm">線上待處理</button>
           <button className="px-5 py-2 opacity-40 text-[10px] font-black tracking-widest">已完成</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">今日預約</div>
            <div className="text-2xl font-black text-slate-900">{appointmentSummary.total}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">未分配</div>
            <div className="text-2xl font-black text-amber-600">{appointmentSummary.unassigned}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">衝突</div>
            <div className="text-2xl font-black text-rose-600">{appointmentSummary.conflicted}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">待處理</div>
            <div className="text-2xl font-black text-violet-600">{appointmentSummary.pending}</div>
          </div>
        </div>

        {scopedAppointments.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center opacity-20 text-slate-400 gap-4">
             <Calendar size={64}/>
             <p className="text-[10px] font-black uppercase tracking-[0.3em]">{currentUser?.role === 'Therapist' ? 'No my appointments' : 'No pending appointments'}</p>
          </div>
        ) : (
          scopedAppointments.map((appt: any) => {
            const selectedAssignableStaff = assignableStaff.find((member: any) => member.id === appt.assignedStaffId);
            const hasPreservedAssignment = !!appt.assignedStaffId && !selectedAssignableStaff && !!appt.assignedStaffName;
            const evaluatedAppointment = {
              ...appt,
              store_id: appt.store_id || currentStore?.id
            };
            const conflicts = appt.assignedStaffId
              ? findAppointmentConflicts(evaluatedAppointment, scopedAppointments, scopedOrderHistory)
              : [];
            const replacements = conflicts.length > 0
              ? findReplacementTherapists(evaluatedAppointment, assignableStaff, scopedAppointments, scopedOrderHistory)
              : [];

            return (
            <div key={appt.id} className="p-6 bg-white rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center justify-between gap-4">
               <div className="flex items-center gap-5">
                  <div className="w-14 h-14 bg-violet-50 text-violet-500 rounded-3xl flex items-center justify-center font-black">
                     <Clock size={24}/>
                  </div>
                  <div>
                    <div className="font-black text-sm text-slate-800">{appt.name}</div>
                    <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2 mt-1">
                      <Calendar size={10}/> {appt.date || 'Today'} <Clock size={10}/> {appt.time}
                    </div>
                    <div className="text-[8px] font-black text-slate-400 mt-1 uppercase tracking-widest">{appt.phone} • {appt.pax} PAX</div>
                  </div>
               </div>
               <div className="flex items-center gap-3">
                  <div className="min-w-[10rem]">
                    <div className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-2">指定技師</div>
                    <select
                      value={selectedAssignableStaff ? appt.assignedStaffId || '' : ''}
                      onChange={e => {
                        const nextStaff = assignableStaff.find((member: any) => member.id === e.target.value) || null;
                        setAppointments((prev: any[]) =>
                          prev.map((row: any) =>
                            row.id === appt.id
                              ? {
                                  ...row,
                                  assignedStaffId: nextStaff?.id || null,
                                  assignedStaffName: nextStaff?.name || null
                                }
                              : row
                          )
                        );
                      }}
                      className="w-full bg-slate-50 rounded-xl px-3 py-2 text-[10px] font-black outline-none"
                    >
                      <option value="">稍後分配</option>
                      {assignableStaff.map((member: any) => (
                        <option key={member.id} value={member.id}>
                          {member.name} {member.dutyStatus === 'BREAK' ? '(BREAK)' : ''}
                        </option>
                      ))}
                    </select>
                    {hasPreservedAssignment ? (
                      <div className="mt-2 text-[9px] font-bold uppercase tracking-widest text-amber-500">
                        已保留原指定: {appt.assignedStaffName}
                      </div>
                    ) : null}
                    {conflicts.length > 0 ? (
                      <div className="mt-3 p-3 bg-rose-50 border border-rose-100 rounded-2xl">
                        <div className="text-[9px] font-black text-rose-600 uppercase tracking-widest">技師時間衝突</div>
                        <div className="text-[10px] font-bold text-rose-500 mt-1">
                          該技師在此時段已有預約或進行中服務，請改派其他技師。
                        </div>
                      </div>
                    ) : null}
                    {replacements.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {replacements.slice(0, 3).map((member: any) => (
                          <button
                            key={member.id}
                            onClick={() => {
                              setAppointments((prev: any[]) =>
                                prev.map((row: any) =>
                                  row.id === appt.id
                                    ? {
                                        ...row,
                                        assignedStaffId: member.id,
                                        assignedStaffName: member.name
                                      }
                                    : row
                                )
                              );
                            }}
                            className="px-3 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-[9px] font-black uppercase tracking-widest"
                          >
                            {member.name} {member.dutyStatus === 'BREAK' ? '(BREAK)' : ''}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
               <div className="flex gap-2">
                  <button onClick={() => setAppointments((p:any)=>p.filter((a: any) => a.id !== appt.id))} className="p-4 bg-slate-100 text-slate-400 rounded-2xl active:scale-95 transition-all"><Trash2 size={18}/></button>
                  <button onClick={() => handleAccept(appt)} className="px-6 py-4 bg-emerald-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-emerald-100 active:scale-95 transition-all">接受並開單</button>
               </div>
            </div>
            </div>
          );
          })
        )}
      </div>
    </div>
  );
};

export const AccountingView = () => {
  const { vouchers, setVouchers, currentUser, customers, setCustomers, currentStore, moneyFlows, setMoneyFlows } = usePos();
  const [activeTab, setActiveTab] = useState('LEDGER');
  const [showAdd, setShowAdd] = useState(false);
  const [newVoucher, setNewVoucher] = useState({ amount: '', note: '', type: 'EXPENSE' });
  const [showKeypad, setShowKeypad] = useState(false);
  const [newMoneyFlow, setNewMoneyFlow] = useState<any>({
    type: 'PAY_IN',
    category: 'CUSTOMER_SETTLEMENT',
    amount: '',
    paymentStatus: 'PAID',
    payerName: '',
    payeeName: '',
    referenceNo: '',
    note: '',
    paidAt: new Date().toISOString().slice(0, 16),
    attachments: []
  });

  const totalExpense = vouchers.reduce((acc, v) => acc + (parseFloat(v.amount) || 0), 0);
  const totalDebt = customers.reduce((acc: number, c: any) => acc + (c.debts?.reduce((s:number, d:any) => s + (d.amount - d.paid), 0) || 0), 0);
  const ledgerCount = vouchers.length;
  const expenseCount = vouchers.filter((v: any) => Number(v.amount) < 0).length;
  const incomeCount = vouchers.filter((v: any) => Number(v.amount) > 0).length;
  const moneyFlowSummary = {
    total: moneyFlows.length,
    payIn: moneyFlows.filter((row: any) => row.type === 'PAY_IN').length,
    payout: moneyFlows.filter((row: any) => row.type === 'PAYOUT').length,
    needReview: moneyFlows.filter((row: any) => row.verificationStatus !== 'MATCHED').length
  };

  const handleAdd = () => {
    if (!newVoucher.amount || !newVoucher.note) return;
    
    const dateStr = new Date().toISOString().split('T')[0].replace(/-/g, '');
    const seq = (vouchers.length + 1).toString().padStart(3, '0');
    const voucherNumber = `${newVoucher.type}-${dateStr}-${seq}`;

    const v = {
      id: `VOU-${Date.now()}`,
      number: voucherNumber,
      ...newVoucher,
      amount: newVoucher.type === 'EXPENSE' ? -Math.abs(parseFloat(newVoucher.amount)) : Math.abs(parseFloat(newVoucher.amount)),
      timestamp: new Date().toISOString(),
      operator: currentUser?.name || 'Admin'
    };
    setVouchers(p => [v, ...p]);
    setShowAdd(false);
    setNewVoucher({ amount: '', note: '', type: 'EXPENSE' });
  };

  const getVoucherColor = (type: string) => {
    switch (type) {
      case 'REC': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case 'RFD': return 'bg-rose-50 text-rose-600 border-rose-100';
      case 'WTH': return 'bg-violet-50 text-violet-600 border-violet-100';
      case 'EXPENSE': return 'bg-amber-50 text-amber-600 border-amber-100';
      case 'SHF': return 'bg-slate-50 text-slate-600 border-slate-100';
      default: return 'bg-slate-50 text-slate-500 border-slate-100';
    }
  };

  const handleMoneyFlowFiles = (files: FileList | null) => {
    if (!files) return;
    const nextFiles = Array.from(files).map((file) => ({
      id: `ATT-${Date.now()}-${file.name}`,
      name: file.name,
      mimeType: file.type || 'application/octet-stream',
      size: file.size,
      uploadedAt: new Date().toISOString()
    }));
    setNewMoneyFlow((prev: any) => ({
      ...prev,
      attachments: [...(prev.attachments || []), ...nextFiles]
    }));
  };

  const handleAddMoneyFlow = () => {
    if (!newMoneyFlow.amount) return;
    const record = createMoneyFlowRecord(
      {
        ...newMoneyFlow,
        amount: Number(newMoneyFlow.amount || 0),
        paidAt: newMoneyFlow.paidAt ? new Date(newMoneyFlow.paidAt).toISOString() : null
      },
      currentUser,
      currentStore
    );
    setMoneyFlows((prev: any[]) => [record, ...prev]);

    const dateStr = new Date().toISOString().split('T')[0].replace(/-/g, '');
    const seq = (vouchers.length + 1).toString().padStart(3, '0');
    const voucher = {
      id: `VOU-MF-${Date.now()}`,
      number: `${record.type === 'PAY_IN' ? 'TOP' : 'EXP'}-${dateStr}-${seq}`,
      type: record.type === 'PAY_IN' ? 'TOP' : 'EXP',
      amount: record.type === 'PAY_IN' ? Math.abs(record.amount) : -Math.abs(record.amount),
      note: `${record.category} · ${record.note || (record.type === 'PAY_IN' ? record.payerName : record.payeeName)}`,
      timestamp: record.createdAt,
      operator: currentUser?.name || 'Admin'
    };
    setVouchers((prev: any[]) => [voucher, ...prev]);

    setNewMoneyFlow({
      type: 'PAY_IN',
      category: 'CUSTOMER_SETTLEMENT',
      amount: '',
      paymentStatus: 'PAID',
      payerName: '',
      payeeName: '',
      referenceNo: '',
      note: '',
      paidAt: new Date().toISOString().slice(0, 16),
      attachments: []
    });
  };

  return (
    <div className="p-5 flex flex-col h-full bg-slate-50 pb-32">
       <div className="flex items-center justify-between mb-8 px-2">
          <h1 className="text-xl font-black italic">會計與財務 (ACCOUNTING)</h1>
          <div className="flex bg-slate-200/50 p-1 rounded-xl">
             <button onClick={() => setActiveTab('LEDGER')} className={cn("px-4 py-2 rounded-lg text-[9px] font-black tracking-widest", activeTab === 'LEDGER' ? "bg-white shadow-sm" : "opacity-40")}>總賬</button>
             <button onClick={() => setActiveTab('PAYFLOW')} className={cn("px-4 py-2 rounded-lg text-[9px] font-black tracking-widest", activeTab === 'PAYFLOW' ? "bg-white shadow-sm" : "opacity-40")}>收付追蹤</button>
             <button onClick={() => setActiveTab('DEBTS')} className={cn("px-4 py-2 rounded-lg text-[9px] font-black tracking-widest", activeTab === 'DEBTS' ? "bg-white shadow-sm" : "opacity-40")}>欠款</button>
             <button onClick={() => setActiveTab('RECON')} className={cn("px-4 py-2 rounded-lg text-[9px] font-black tracking-widest", activeTab === 'RECON' ? "bg-white shadow-sm" : "opacity-40")}>對賬</button>
          </div>
       </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-6">
        <div className="p-4 bg-white rounded-2xl border border-slate-100">
          <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">總記錄數</div>
          <div className="text-2xl font-black text-slate-900">{ledgerCount}</div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-slate-100">
          <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">支出筆數</div>
          <div className="text-2xl font-black text-rose-600">{expenseCount}</div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-slate-100">
          <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">收入筆數</div>
          <div className="text-2xl font-black text-emerald-600">{incomeCount}</div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-slate-100">
          <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">總欠款</div>
          <div className="text-2xl font-black text-amber-600">RM {totalDebt.toFixed(2)}</div>
        </div>
      </div>

       {activeTab === 'LEDGER' && (
         <div className="flex-1 flex flex-col min-h-0">
           <div className="bg-slate-900 rounded-[3rem] p-10 mb-8 text-white relative overflow-hidden shadow-2xl shrink-0">
              <div className="flex justify-between items-start">
                 <div>
                    <div className="text-[9px] font-black opacity-40 uppercase tracking-[0.2em] mb-2">Net Cash Flow</div>
                    <div className="text-4xl font-black font-mono tracking-tighter">RM {totalExpense.toFixed(2)}</div>
                 </div>
                 <button onClick={() => setShowAdd(true)} className="p-4 bg-white text-slate-900 rounded-2xl shadow-xl active:scale-95 transition-all"><Plus size={20}/></button>
              </div>
              <DollarSign size={100} className="absolute -bottom-8 -right-8 opacity-10 rotate-12" />
           </div>

           <div className="flex-1 overflow-y-auto space-y-4">
             {vouchers.length === 0 ? (
               <div className="h-64 flex flex-col items-center justify-center opacity-20 text-slate-400 gap-4">
                  <Receipt size={64}/>
                 <p className="text-[10px] font-black uppercase tracking-[0.3em]">目前沒有財務記錄</p>
               </div>
             ) : (
               vouchers.map(v => (
                 <div key={v.id} className="p-6 bg-white rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between">
                    <div className="flex items-center gap-4">
                       <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center font-black text-[9px] border", getVoucherColor(v.type))}>{v.type.substring(0,3)}</div>
                       <div>
                         <div className="font-black text-xs text-slate-800">{v.note}</div>
                         <div className="flex items-center gap-2 mt-1">
                           <span className={cn("text-[7px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider", getVoucherColor(v.type))}>{v.number}</span>
                           <div className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{new Date(v.timestamp).toLocaleString()}</div>
                         </div>
                          <div className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-2">類型 {v.type} · 操作人 {v.operator}</div>
                       </div>
                    </div>
                    <div className="text-right">
                       <div className="text-[7px] font-black opacity-30 uppercase tracking-widest leading-none mb-1">OP: {v.operator}</div>
                       <div className={cn("font-black font-mono text-sm", v.amount < 0 ? "text-rose-500" : "text-emerald-500")}>
                         {v.amount < 0 ? '-' : '+'} RM {Math.abs(v.amount).toFixed(2)}
                       </div>
                    </div>
                 </div>
               ))
             )}
           </div>
         </div>
       )}

       {activeTab === 'DEBTS' && (
         <div className="flex-1 overflow-y-auto space-y-6">
            <div className="p-10 bg-rose-50 border border-rose-100 rounded-[3rem] text-center">
               <div className="text-[10px] font-black text-rose-500 uppercase tracking-widest mb-2">Total Uncollected Debt</div>
               <div className="text-5xl font-black font-mono text-rose-600 tracking-tighter leading-none">RM {totalDebt.toFixed(2)}</div>
            </div>
            <div className="p-4 bg-white rounded-2xl border border-slate-100 text-[10px] font-bold text-slate-500">
              待收欠款顧客清單，請優先跟進金額較高或最久未收款的帳目
            </div>

            <div className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-sm">
               {customers.filter((c:any) => (c.debts?.length || 0) > 0).length === 0 ? (
                 <div className="p-10 text-center text-slate-400 text-[10px] font-black uppercase tracking-widest">目前沒有欠款記錄</div>
               ) : (
               <table className="w-full text-left">
                  <thead className="bg-slate-50 text-[8px] font-black uppercase tracking-widest text-slate-400">
                     <tr>
                        <th className="px-8 py-5">Customer</th>
                        <th className="px-8 py-5">Amount</th>
                        <th className="px-8 py-5">Date</th>
                        <th className="px-8 py-5">Action</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-[11px] font-bold">
                     {customers.filter((c:any) => (c.debts?.length || 0) > 0).map((c:any) => (
                       <tr key={c.id}>
                          <td className="px-8 py-5">
                             <div className="text-slate-800">{c.name}</div>
                             <div className="text-[8px] font-black text-slate-400 font-mono italic">{c.phone}</div>
                          </td>
                          <td className="px-8 py-5 font-mono text-rose-500">RM {c.debts.reduce((s:number, d:any)=>s+(d.amount-d.paid),0).toFixed(2)}</td>
                          <td className="px-8 py-5 text-slate-400">{new Date(c.debts[0].timestamp).toLocaleDateString()}</td>
                          <td className="px-8 py-5">
                             <button className="text-[9px] font-black text-violet-600 uppercase tracking-widest border-b border-violet-200">Collect</button>
                          </td>
                       </tr>
                     ))}
                  </tbody>
               </table>
               )}
            </div>
         </div>
       )}

       {activeTab === 'PAYFLOW' && (
         <div className="flex-1 overflow-y-auto space-y-6">
           <div className="rounded-[2.5rem] bg-gradient-to-br from-slate-900 via-emerald-700 to-emerald-500 p-6 text-white shadow-2xl shadow-emerald-100">
             <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
               <div>
                 <div className="text-[10px] font-black uppercase tracking-[0.3em] opacity-60">Money Flow Desk</div>
                 <div className="text-3xl font-black mt-2">收付追蹤工作台</div>
                 <div className="text-sm font-bold opacity-80 mt-3">直接記錄 Pay In / Payout、上傳憑證、查看校驗與追蹤狀態。</div>
               </div>
               <div className="grid grid-cols-2 gap-3 min-w-[280px]">
                 <div className="rounded-2xl bg-white/10 p-4">
                   <div className="text-[8px] font-black uppercase tracking-widest opacity-70">Pay In</div>
                   <div className="text-2xl font-black mt-2">{moneyFlowSummary.payIn}</div>
                 </div>
                 <div className="rounded-2xl bg-white/10 p-4">
                   <div className="text-[8px] font-black uppercase tracking-widest opacity-70">Payout</div>
                   <div className="text-2xl font-black mt-2">{moneyFlowSummary.payout}</div>
                 </div>
               </div>
             </div>
           </div>

           <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
             <div className="p-4 bg-white rounded-2xl border border-slate-100">
               <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">收付記錄</div>
               <div className="text-2xl font-black text-slate-900">{moneyFlowSummary.total}</div>
             </div>
             <div className="p-4 bg-white rounded-2xl border border-slate-100">
               <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Pay In</div>
               <div className="text-2xl font-black text-emerald-600">{moneyFlowSummary.payIn}</div>
             </div>
             <div className="p-4 bg-white rounded-2xl border border-slate-100">
               <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Payout</div>
               <div className="text-2xl font-black text-rose-600">{moneyFlowSummary.payout}</div>
             </div>
             <div className="p-4 bg-white rounded-2xl border border-slate-100">
               <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">待複核</div>
               <div className="text-2xl font-black text-amber-600">{moneyFlowSummary.needReview}</div>
             </div>
           </div>

           <div className="bg-white rounded-[2.5rem] border border-slate-100 p-6 space-y-4 shadow-sm">
             <div className="flex items-center justify-between gap-4">
               <div>
                 <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Pay In / Payout</div>
                 <div className="text-lg font-black text-slate-900">新增收付追蹤</div>
               </div>
               <div className="text-[10px] font-bold text-slate-400">當前分店：{currentStore?.name || '未選擇'}</div>
             </div>

             <div className="grid grid-cols-2 gap-3">
               <button onClick={() => setNewMoneyFlow((prev: any) => ({ ...prev, type: 'PAY_IN' }))} className={cn("p-4 rounded-2xl font-black text-[10px] uppercase tracking-widest border", newMoneyFlow.type === 'PAY_IN' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-50 border-slate-100 text-slate-500')}>Pay In</button>
               <button onClick={() => setNewMoneyFlow((prev: any) => ({ ...prev, type: 'PAYOUT' }))} className={cn("p-4 rounded-2xl font-black text-[10px] uppercase tracking-widest border", newMoneyFlow.type === 'PAYOUT' ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-slate-50 border-slate-100 text-slate-500')}>Payout</button>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
               <input value={newMoneyFlow.category} onChange={e => setNewMoneyFlow((prev: any) => ({ ...prev, category: e.target.value }))} placeholder="類別，例如 CUSTOMER_SETTLEMENT / PURCHASE_PAYMENT" className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold text-sm" />
               <input value={newMoneyFlow.amount} onChange={e => setNewMoneyFlow((prev: any) => ({ ...prev, amount: e.target.value }))} placeholder="金額" type="number" className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold text-sm" />
               <input value={newMoneyFlow.payerName} onChange={e => setNewMoneyFlow((prev: any) => ({ ...prev, payerName: e.target.value }))} placeholder="付款方 / 入账来源" className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold text-sm" />
               <input value={newMoneyFlow.payeeName} onChange={e => setNewMoneyFlow((prev: any) => ({ ...prev, payeeName: e.target.value }))} placeholder="收款方 / 出账对象" className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold text-sm" />
               <input value={newMoneyFlow.referenceNo} onChange={e => setNewMoneyFlow((prev: any) => ({ ...prev, referenceNo: e.target.value }))} placeholder="付款参考号 / 收据号" className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold text-sm" />
               <select value={newMoneyFlow.paymentStatus} onChange={e => setNewMoneyFlow((prev: any) => ({ ...prev, paymentStatus: e.target.value }))} className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold text-sm">
                 <option value="UNPAID">未付款</option>
                 <option value="PARTIAL">部分付款</option>
                 <option value="PAID">已付款</option>
                 <option value="REFUNDING">退款中</option>
                 <option value="REFUNDED">已退款</option>
               </select>
               <input value={newMoneyFlow.paidAt} onChange={e => setNewMoneyFlow((prev: any) => ({ ...prev, paidAt: e.target.value }))} type="datetime-local" className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold text-sm" />
               <label className="w-full p-4 bg-slate-50 rounded-2xl font-bold text-sm text-slate-500 flex items-center justify-between cursor-pointer">
                 <span>拍照 / 上傳憑證</span>
                 <Camera size={18} />
                 <input type="file" multiple className="hidden" accept="image/*,.pdf" onChange={e => handleMoneyFlowFiles(e.target.files)} />
               </label>
             </div>

             <textarea value={newMoneyFlow.note} onChange={e => setNewMoneyFlow((prev: any) => ({ ...prev, note: e.target.value }))} placeholder="備註 / 購買原因 / 驗收說明" className="w-full min-h-[96px] p-4 bg-slate-50 rounded-2xl outline-none font-bold text-sm resize-none" />

             {(newMoneyFlow.attachments || []).length > 0 && (
               <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
                 <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">已附憑證</div>
                 {(newMoneyFlow.attachments || []).map((file: any) => (
                   <div key={file.id} className="text-[10px] font-bold text-slate-600">{file.name}</div>
                 ))}
               </div>
             )}

             <div className="rounded-2xl bg-slate-50 border border-slate-100 px-4 py-4">
               <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">操作提示</div>
               <div className="text-[11px] font-bold text-slate-600">支出請填寫收款對象與原因，收入請填付款來源；已付款記錄請盡量附上憑證照片。</div>
             </div>

             <div className="flex justify-end">
               <button onClick={handleAddMoneyFlow} className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-xl">記錄收付</button>
             </div>
           </div>

           <div className="space-y-4">
             {moneyFlows.length === 0 ? (
               <div className="p-10 text-center text-slate-400 text-[10px] font-black uppercase tracking-widest bg-white rounded-[2.5rem] border border-slate-100">{getEmptyStateCopy('no_money_flows')}</div>
             ) : (
               moneyFlows.map((flow: any) => {
                 const timeline = buildMoneyFlowTimeline(flow);
                 return (
                   <div key={flow.id} className="bg-white rounded-[2.5rem] border border-slate-100 p-6 space-y-4">
                     <div className="flex items-start justify-between gap-4">
                       <div>
                         <div className="flex items-center gap-2 flex-wrap">
                           <span className={cn('px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest', flow.type === 'PAY_IN' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700')}>{flow.type}</span>
                           <span className={cn('px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest', flow.verificationStatus === 'MATCHED' ? 'bg-emerald-50 text-emerald-700' : flow.verificationStatus === 'MISMATCH' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700')}>{getVerificationStatusCopy(flow.verificationStatus)}</span>
                           <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-[9px] font-black uppercase tracking-widest">{flow.paymentStatus}</span>
                         </div>
                         <div className="text-lg font-black text-slate-900 mt-3">{flow.category}</div>
                         <div className="text-[10px] font-bold text-slate-500 mt-2">
                           付款方：{flow.payerName || '-'} · 收款方：{flow.payeeName || '-'} · 參考號：{flow.referenceNo || '-'}
                         </div>
                       </div>
                       <div className="text-right">
                         <div className={cn('text-2xl font-black font-mono', flow.type === 'PAY_IN' ? 'text-emerald-600' : 'text-rose-600')}>
                           {flow.type === 'PAY_IN' ? '+' : '-'}RM {Number(flow.amount || 0).toFixed(2)}
                         </div>
                         <div className="text-[9px] font-bold text-slate-400 mt-2">{new Date(flow.createdAt).toLocaleString()}</div>
                       </div>
                     </div>

                     {flow.note && (
                       <div className="text-[10px] font-bold text-slate-600">{flow.note}</div>
                     )}

                     {(flow.attachments || []).length > 0 && (
                       <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                         <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">憑證附件</div>
                         {(flow.attachments || []).map((file: any) => (
                           <div key={file.id} className="text-[10px] font-bold text-slate-600">{file.name}</div>
                         ))}
                       </div>
                     )}

                     {Array.isArray(flow.verificationNotes) && flow.verificationNotes.length > 0 && (
                       <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100">
                         <div className="text-[9px] font-black text-amber-500 uppercase tracking-widest mb-2">自動校驗提示</div>
                         {flow.verificationNotes.map((note: string, idx: number) => (
                           <div key={idx} className="text-[10px] font-bold text-amber-700">{note}</div>
                         ))}
                       </div>
                     )}

                     <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                       {timeline.map((entry: any) => (
                         <div key={`${flow.id}-${entry.type}`} className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                           <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{entry.type}</div>
                           <div className="text-[10px] font-black text-slate-700 mt-2">{entry.label}</div>
                           <div className="text-[9px] font-bold text-slate-400 mt-2">{entry.at ? new Date(entry.at).toLocaleString() : '-'}</div>
                         </div>
                       ))}
                     </div>
                   </div>
                 );
               })
             )}
           </div>
         </div>
       )}

       {activeTab === 'RECON' && (
         <div className="flex-1 flex flex-col items-center justify-center space-y-8 p-12 text-center">
            <div className="p-12 bg-white rounded-[4rem] shadow-xl border border-slate-100 space-y-6 w-full max-w-md">
               <div className="w-24 h-24 bg-slate-50 rounded-[2.5rem] flex items-center justify-center mx-auto text-slate-300">
                  <FileText size={48}/>
               </div>
               <h3 className="text-xl font-black text-slate-800">銀行對賬 (BANK RECON)</h3>
              <p className="text-xs font-bold text-slate-400 max-w-xs mx-auto uppercase tracking-wide leading-relaxed">目前支援匯入銀行 CSV 對賬草稿，尚未接銀行自動串接。</p>
               <button className="w-full py-5 bg-slate-900 text-white rounded-3xl font-black text-xs uppercase tracking-widest shadow-xl shadow-slate-200 active:scale-95 transition-all">選擇 CSV 檔案</button>
            </div>
            <div className="text-[8px] font-black text-slate-300 uppercase tracking-[0.3em] font-mono italic flex items-center gap-2">
               <Shield size={12}/> Supported formats: Maybank, Public Bank, CIMB
            </div>
         </div>
       )}

       <AnimatePresence>
         {showAdd && (
           <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-md">
             <motion.div initial={{ scale:0.9, opacity:0 }} animate={{ scale:1, opacity:1 }} className="bg-white rounded-[3rem] p-10 w-full max-w-sm shadow-2xl">
               <h2 className="text-2xl font-black mb-8 text-slate-800 italic underline">新增開支/開銷</h2>
               <div className="space-y-4 mb-10">
                 <button 
                   onClick={() => setShowKeypad(true)}
                   className="w-full p-5 bg-slate-50 rounded-2xl flex items-center justify-between font-black text-sm text-slate-800 border-2 border-transparent hover:border-violet-100 transition-all"
                 >
                    <span className="opacity-30 uppercase text-[10px]">金額 (RM)</span>
                    <span className="text-xl font-mono">RM {parseFloat(newVoucher.amount || '0').toFixed(2)}</span>
                 </button>
                 <input type="text" placeholder="描述原因 (NOTE)" value={newVoucher.note} onChange={e => setNewVoucher({...newVoucher, note: e.target.value})} className="w-full p-5 bg-slate-50 rounded-2xl outline-none font-bold text-sm" />
                 <select value={newVoucher.type} onChange={e => setNewVoucher({...newVoucher, type: e.target.value})} className="w-full p-5 bg-slate-50 rounded-2xl outline-none font-black text-[10px] uppercase tracking-widest">
                    <option value="EXPENSE">EXPENSE (開支)</option>
                    <option value="PAYOUT">PAYOUT (提款)</option>
                    <option value="OTHER">OTHER (其他)</option>
                 </select>
               </div>
               <div className="grid grid-cols-2 gap-4">
                 <button onClick={() => setShowAdd(false)} className="py-4 bg-slate-100 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500">取消</button>
                 <button onClick={handleAdd} className="py-4 bg-rose-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-rose-200">確認記錄</button>
               </div>
             </motion.div>
           </div>
         )}
       </AnimatePresence>

       <AnimatePresence>
         {showKeypad && (
           <VirtualKeypad 
             value={newVoucher.amount}
             onChange={(v: string) => setNewVoucher({...newVoucher, amount: v})}
             onConfirm={() => setShowKeypad(false)}
             onCancel={() => { setNewVoucher({...newVoucher, amount: ''}); setShowKeypad(false); }}
             title="输入开支金额"
           />
         )}
       </AnimatePresence>
    </div>
  );
};

export const NotificationCenter = ({ notifications, setNotifications }: any) => {
  return (
    <div className="p-5 flex flex-col h-full bg-slate-50 pb-32">
      <div className="flex items-center justify-between mb-8 px-2">
        <h1 className="text-xl font-black italic">通知中心 (NOTIFICATIONS)</h1>
        <button onClick={() => setNotifications([])} className="text-[10px] font-black text-rose-500 uppercase tracking-widest underline">全部清除</button>
      </div>
      <div className="flex-1 overflow-y-auto space-y-4">
        {notifications.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center opacity-20 text-slate-400 gap-4">
            <Globe size={64}/>
            <p className="text-[10px] font-black uppercase tracking-[0.3em]">No notifications</p>
          </div>
        ) : (
          notifications.map((n: any) => (
            <div key={n.id} className="p-6 bg-white rounded-[2.5rem] border border-slate-100 shadow-sm flex items-start gap-5">
              <div className="w-12 h-12 bg-violet-50 text-violet-500 rounded-2xl flex items-center justify-center shrink-0">
                {n.type === 'service' ? <Clock size={20}/> : <TrendingUp size={20}/>}
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start mb-1">
                  <div className="font-black text-sm text-slate-800">{n.title}</div>
                  <div className="text-[8px] font-bold text-slate-400 uppercase">{new Date(n.timestamp).toLocaleTimeString()}</div>
                </div>
                <p className="text-[11px] font-medium text-slate-500 leading-relaxed">{n.message}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const InventoryView = ({ inventory, setInventory }: any) => {
  const { currentUser, currentStore, addAuditLog, inventoryMovements, setInventoryMovements } = usePos() as any;
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [operationModal, setOperationModal] = useState<null | { type: 'IN' | 'OUT' | 'LOSS'; item: any }>(null);
  const [operationQuantity, setOperationQuantity] = useState(1);
  const [operationNote, setOperationNote] = useState('');
  const [stocktakes, setStocktakes] = useState<any[]>(() => {
    const saved = localStorage.getItem('stocktakes');
    return saved ? JSON.parse(saved) : [];
  });
  const [activeStocktake, setActiveStocktake] = useState<any | null>(null);
  const [stocktakeName, setStocktakeName] = useState('');
  const [suppliers, setSuppliers] = useState<any[]>(() => {
    const saved = localStorage.getItem('suppliers');
    return saved ? JSON.parse(saved) : [];
  });
  const [purchaseOrders, setPurchaseOrders] = useState<any[]>(() => {
    const saved = localStorage.getItem('purchaseOrders');
    return saved ? JSON.parse(saved) : [];
  });
  const [purchaseReceipts, setPurchaseReceipts] = useState<any[]>(() => {
    const saved = localStorage.getItem('purchaseReceipts');
    return saved ? JSON.parse(saved) : [];
  });
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [supplierDraft, setSupplierDraft] = useState({ name: '', contactName: '', phone: '', note: '' });
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [purchaseDraft, setPurchaseDraft] = useState({
    supplierId: '',
    note: '',
    lines: [{ inventoryId: '', orderedQuantity: 1 }]
  });
  const [selectedRestockItems, setSelectedRestockItems] = useState<Record<string, number>>({});
  const [receivingOrderId, setReceivingOrderId] = useState<string | null>(null);
  const [receivingLines, setReceivingLines] = useState<Record<string, number>>({});
  const canAdjustInventory = canPerformAction(currentUser?.role, 'inventory.adjust');
  const scopedInventory = filterRowsByStore(inventory, currentStore);
  const restockData = buildRestockAlerts(scopedInventory, currentStore);
  const recentOperationMovements = filterInventoryMovementsByStore(inventoryMovements || [], currentStore)
    .filter((movement: any) => ['IN', 'OUT', 'LOSS', 'PURCHASE_IN'].includes(movement.type))
    .slice(0, 8);
  const scopedStocktakes = stocktakes
    .filter((stocktake: any) => !currentStore?.id || stocktake.storeId === currentStore.id)
    .slice(0, 5);
  const scopedSuppliers = suppliers.filter((supplier: any) => !currentStore?.id || supplier.storeId === currentStore.id);
  const scopedPurchaseOrders = purchaseOrders
    .filter((order: any) => !currentStore?.id || order.storeId === currentStore.id)
    .slice(0, 8);
  const scopedPurchaseReceipts = purchaseReceipts
    .filter((receipt: any) => !currentStore?.id || receipt.storeId === currentStore.id)
    .slice(0, 8);
  const selectedRestockCount = Object.keys(selectedRestockItems).length;
  const selectedRestockQuantity = Object.values(selectedRestockItems).reduce(
    (sum: number, value: any) => sum + Number(value || 0),
    0
  );
  const projectedStock =
    operationModal?.type === 'IN'
      ? Number(operationModal?.item?.stock || 0) + Number(operationQuantity || 0)
      : Number(operationModal?.item?.stock || 0) - Number(operationQuantity || 0);

  const getPurchaseStatusCopy = (status: string) =>
    status === 'RECEIVED' ? '已收完' : status === 'PARTIAL' ? '部分到貨' : '待收貨';

  useEffect(() => {
    localStorage.setItem('stocktakes', JSON.stringify(stocktakes));
  }, [stocktakes]);

  useEffect(() => {
    localStorage.setItem('suppliers', JSON.stringify(suppliers));
  }, [suppliers]);

  useEffect(() => {
    localStorage.setItem('purchaseOrders', JSON.stringify(purchaseOrders));
  }, [purchaseOrders]);

  useEffect(() => {
    localStorage.setItem('purchaseReceipts', JSON.stringify(purchaseReceipts));
  }, [purchaseReceipts]);

  const openOperationModal = (type: 'IN' | 'OUT' | 'LOSS', item: any) => {
    setOperationModal({ type, item });
    setOperationQuantity(1);
    setOperationNote('');
  };

  const closeOperationModal = () => {
    setOperationModal(null);
    setOperationQuantity(1);
    setOperationNote('');
  };

  const handleStartStocktake = () => {
    if (!canAdjustInventory) {
      alert('你的角色不能調整庫存。');
      return;
    }

    const draft = createStocktakeDraft(
      stocktakeName || `盤點 ${new Date().toLocaleDateString()}`,
      currentStore,
      scopedInventory
    );
    setActiveStocktake(draft);
  };

  const handleStocktakeCountChange = (inventoryId: string, rawValue: string) => {
    if (!activeStocktake) return;
    const nextValue = rawValue === '' ? null : parseInt(rawValue, 10);
    setActiveStocktake((prev: any) => applyCountedQuantity(prev, inventoryId, nextValue));
  };

  const handleCreateSupplier = () => {
    try {
      const supplier = createSupplier(supplierDraft, currentStore);
      setSuppliers((prev: any[]) => [supplier, ...prev].slice(0, 100));
      setSupplierDraft({ name: '', contactName: '', phone: '', note: '' });
      setShowSupplierModal(false);
    } catch (error: any) {
      if (error.message === 'SUPPLIER_NAME_REQUIRED') {
        alert('供應商名稱必填。');
      }
    }
  };

  const handlePurchaseLineChange = (index: number, key: 'inventoryId' | 'orderedQuantity', value: string) => {
    setPurchaseDraft((prev: any) => ({
      ...prev,
      lines: prev.lines.map((line: any, lineIndex: number) =>
        lineIndex === index
          ? {
              ...line,
              [key]: key === 'orderedQuantity' ? Number(value || 0) : value
            }
          : line
      )
    }));
  };

  const handleAddPurchaseLine = () => {
    setPurchaseDraft((prev: any) => ({
      ...prev,
      lines: [...prev.lines, { inventoryId: '', orderedQuantity: 1 }]
    }));
  };

  const handleRemovePurchaseLine = (index: number) => {
    setPurchaseDraft((prev: any) => ({
      ...prev,
      lines: prev.lines.filter((_: any, lineIndex: number) => lineIndex !== index)
    }));
  };

  const handleCreatePurchaseOrder = () => {
    const supplier = scopedSuppliers.find((row: any) => row.id === purchaseDraft.supplierId);
    const items = purchaseDraft.lines
      .map((line: any) => {
        const inventoryItem = scopedInventory.find((item: any) => item.id === line.inventoryId);
        return inventoryItem
          ? {
              inventoryId: inventoryItem.id,
              itemName: inventoryItem.name,
              sku: inventoryItem.sku,
              orderedQuantity: Number(line.orderedQuantity || 0)
            }
          : null;
      })
      .filter(Boolean);

    try {
      const order = createPurchaseOrder(
        { supplier, note: purchaseDraft.note, items },
        currentStore,
        currentUser
      );
      setPurchaseOrders((prev: any[]) => [order, ...prev].slice(0, 100));
      setPurchaseDraft({
        supplierId: '',
        note: '',
        lines: [{ inventoryId: '', orderedQuantity: 1 }]
      });
      setSelectedRestockItems({});
      setShowPurchaseModal(false);
    } catch (error: any) {
      if (error.message === 'PURCHASE_ITEMS_REQUIRED') {
        alert('採購單至少需要一筆商品。');
      } else if (error.message === 'INVALID_ORDER_QUANTITY') {
        alert('採購數量必須大於 0。');
      }
    }
  };

  const toggleRestockSelection = (alert: any) => {
    setSelectedRestockItems((prev: any) => {
      if (prev[alert.inventoryId] !== undefined) {
        const next = { ...prev };
        delete next[alert.inventoryId];
        return next;
      }

      return {
        ...prev,
        [alert.inventoryId]: alert.recommendedQuantity
      };
    });
  };

  const updateRestockQuantity = (inventoryId: string, value: string) => {
    setSelectedRestockItems((prev: any) => ({
      ...prev,
      [inventoryId]: Math.max(Number(value || 0), 0)
    }));
  };

  const selectedAlertRows = restockData.alerts
    .filter((row: any) => selectedRestockItems[row.inventoryId] !== undefined)
    .map((row: any) => ({
      ...row,
      selectedQuantity: selectedRestockItems[row.inventoryId]
    }));

  const handleStartRestockPurchase = (alerts: any[]) => {
    try {
      const draft = createRestockPurchaseDraft(alerts);
      setPurchaseDraft(draft);
      setShowPurchaseModal(true);
    } catch (error: any) {
      if (error.message === 'RESTOCK_SELECTION_REQUIRED') {
        alert('請先選擇至少一項補貨商品。');
      }
    }
  };

  const openReceiving = (order: any) => {
    setReceivingOrderId(order.id);
    setReceivingLines(
      Object.fromEntries(order.items.map((item: any) => [item.inventoryId, 0]))
    );
  };

  const handleSubmitReceipt = () => {
    const order = purchaseOrders.find((row: any) => row.id === receivingOrderId);
    if (!order) return;

    try {
      const result = applyPurchaseReceipt(
        order,
        order.items.map((item: any) => ({
          inventoryId: item.inventoryId,
          receivedThisTime: Number(receivingLines[item.inventoryId] || 0)
        })),
        currentStore,
        currentUser
      );

      setPurchaseOrders((prev: any[]) =>
        prev.map((row: any) => (row.id === order.id ? result.updatedOrder : row))
      );

      const movements = result.receipt.lines
        .filter((line: any) => Number(line.receivedThisTime || 0) > 0)
        .map((line: any) => {
          const currentItem = inventory.find((item: any) => item.id === line.inventoryId);
          const nextItem = {
            ...(currentItem || {}),
            stock: Number(currentItem?.stock || 0) + Number(line.receivedThisTime || 0)
          };

          return buildInventoryMovement(
            currentItem,
            nextItem,
            currentStore,
            currentUser,
            'PURCHASE_IN',
            `採購入庫：${result.updatedOrder.orderNumber}`
          );
        });

      setInventory((prev: any[]) =>
        prev.map((item: any) => {
          const line = result.receipt.lines.find(
            (row: any) => row.inventoryId === item.id && Number(row.receivedThisTime || 0) > 0
          );
          return line
            ? { ...item, stock: Number(item.stock || 0) + Number(line.receivedThisTime || 0) }
            : item;
        })
      );

      setInventoryMovements((prev: any[]) => [...movements, ...prev].slice(0, 1000));
      setPurchaseReceipts((prev: any[]) => [result.receipt, ...prev].slice(0, 100));
      setReceivingOrderId(null);
      setReceivingLines({});
    } catch (error: any) {
      if (error.message === 'EMPTY_RECEIPT') {
        alert('本次收貨至少要有一筆大於 0。');
      } else if (error.message === 'OVER_RECEIPT') {
        alert('本次收貨不可超過待收數量。');
      } else if (error.message === 'INVALID_RECEIPT_QUANTITY') {
        alert('收貨數量不可小於 0。');
      }
    }
  };

  const handleSave = () => {
    if (!canAdjustInventory) {
      alert('你的角色不能調整庫存。');
      return;
    }
    if (!editing.name) return;
    if (!isInventoryMovementNoteValid(editing.movementType || 'ADJUST', editing.note)) {
      alert('損耗記錄必須填寫原因。');
      return;
    }
    const previous = editing.id ? inventory.find((i: any) => i.id === editing.id) : null;
    const nextItem = editing.id
      ? { ...editing, store_id: editing.store_id || currentStore?.id }
      : { ...editing, id: Date.now().toString(), store_id: editing.store_id || currentStore?.id };
    const movement = buildInventoryMovement(
      previous,
      nextItem,
      currentStore,
      currentUser,
      editing.movementType || 'ADJUST',
      editing.note
    );
    if (editing.id) {
      setInventory(prev => prev.map(i => i.id === editing.id ? nextItem : i));
    } else {
      setInventory(prev => [...prev, nextItem]);
    }
    setInventoryMovements((prev: any[]) => [movement, ...prev].slice(0, 1000));
    addAuditLog('INVENTORY_ADJUST', 'INVENTORY', nextItem.id, buildInventoryAdjustmentDetails(previous, nextItem, currentStore, editing.note));
    setShowAdd(false);
  };

  const handleInventoryOperationSubmit = () => {
    if (!operationModal) return;

    const currentItem = inventory.find((row: any) => row.id === operationModal.item.id) || operationModal.item;

    try {
      const result = applyInventoryOperation(currentItem, {
        type: operationModal.type,
        quantity: operationQuantity,
        note: operationNote
      });

      setInventory((prev: any[]) =>
        prev.map((row: any) => (row.id === currentItem.id ? result.nextItem : row))
      );

      const movement = buildInventoryMovement(
        currentItem,
        result.nextItem,
        currentStore,
        currentUser,
        result.movementType,
        result.note
      );

      setInventoryMovements((prev: any[]) => [movement, ...prev].slice(0, 1000));
      addAuditLog(
        'INVENTORY_ADJUST',
        'INVENTORY',
        result.nextItem.id,
        buildInventoryAdjustmentDetails(currentItem, result.nextItem, currentStore, result.note)
      );
      closeOperationModal();
    } catch (error: any) {
      if (error.message === 'NEGATIVE_STOCK') alert(getActionErrorCopy('NEGATIVE_STOCK'));
      else if (error.message === 'LOSS_NOTE_REQUIRED') alert(getActionErrorCopy('LOSS_NOTE_REQUIRED'));
      else if (error.message === 'INVALID_QUANTITY') alert('數量必須大於 0。');
    }
  };

  const handleCompleteStocktake = () => {
    if (!activeStocktake) return;

    try {
      const countedCount = Number(activeStocktake.summary?.countedCount || 0);
      const pendingCount = Number(activeStocktake.summary?.pendingCount || 0);
      const differenceCount = Number(activeStocktake.summary?.differenceCount || 0);
      if (pendingCount > 0) {
        alert(`仍有 ${pendingCount} 項未盤點，不能完成盤點。`);
        return;
      }
      const confirmed = window.confirm(
        `即將完成盤點。\n已盤點 ${countedCount} 項，差異 ${differenceCount} 項。\n確認後將寫入庫存調整。`
      );
      if (!confirmed) return;

      const result = finalizeStocktake(activeStocktake);

      setInventory((prev: any[]) =>
        prev.map((item: any) => {
          const adjustment = result.adjustments.find((row: any) => row.inventoryId === item.id);
          return adjustment ? { ...item, stock: adjustment.countedQuantity } : item;
        })
      );

      const stocktakeMovements = result.adjustments.map((adjustment: any) => {
        const currentItem = inventory.find((item: any) => item.id === adjustment.inventoryId);
        const nextItem = {
          ...(currentItem || {}),
          stock: adjustment.countedQuantity
        };

        return buildInventoryMovement(
          currentItem,
          nextItem,
          currentStore,
          currentUser,
          'STOCKTAKE_ADJUST',
          `盤點調整：${result.completedStocktake.name}`
        );
      });

      setInventoryMovements((prev: any[]) => [...stocktakeMovements, ...prev].slice(0, 1000));
      setStocktakes((prev: any[]) => [result.completedStocktake, ...prev].slice(0, 100));
      setActiveStocktake(null);
      setStocktakeName('');
    } catch (error: any) {
      if (error.message === 'STOCKTAKE_INCOMPLETE') {
        alert('仍有商品未輸入實盤數，不能完成盤點。');
      }
    }
  };

  return (
    <div className="p-5 flex flex-col h-full bg-slate-50">
      <div className="flex items-center justify-between mb-8 px-2">
        <h1 className="text-xl font-black">庫存管理 (INVENTORY)</h1>
        {canAdjustInventory && (
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowSupplierModal(true)}
              className="px-4 py-3 bg-white rounded-2xl border border-slate-200 font-black text-[10px] uppercase tracking-widest"
            >
              供應商
            </button>
            <button
              onClick={() => setShowPurchaseModal(true)}
              className="px-4 py-3 bg-sky-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest"
            >
              建立採購單
            </button>
            <input
              type="text"
              placeholder="盤點名稱（選填）"
              value={stocktakeName}
              onChange={e => setStocktakeName(e.target.value)}
              className="px-4 py-3 bg-white rounded-2xl border border-slate-200 outline-none font-bold text-sm"
            />
            <button
              onClick={handleStartStocktake}
              className="px-4 py-3 bg-amber-500 text-white rounded-2xl shadow-xl font-black text-[10px] uppercase tracking-widest"
            >
              開始盤點
            </button>
            <button onClick={() => { setEditing({ name: '', sku: '', stock: 0, alertLevel: 5, price: 0, store_id: currentStore?.id, note: '', movementType: 'IN' }); setShowAdd(true); }} className="p-4 bg-slate-900 text-white rounded-2xl shadow-xl"><Plus size={20}/></button>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto space-y-4">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">當前分店</div>
            <div className="text-lg font-black text-slate-900">{currentStore?.name || '未選擇'}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">庫存商品</div>
            <div className="text-2xl font-black text-slate-900">{scopedInventory.length}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">待收採購</div>
            <div className="text-2xl font-black text-amber-600">
              {scopedPurchaseOrders.filter((order: any) => order.status !== 'RECEIVED').length}
            </div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">補貨已選</div>
            <div className="text-2xl font-black text-sky-600">{selectedRestockCount}</div>
          </div>
        </div>

        {activeStocktake && (
          <div className="p-6 bg-white rounded-[2.5rem] border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">盤點進行中</div>
                <div className="text-lg font-black text-slate-900 mt-1">{activeStocktake.name}</div>
                <div className="text-[10px] font-bold text-slate-400 mt-1">{activeStocktake.storeName || currentStore?.name}</div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-emerald-50 rounded-2xl">
                  <div className="text-[9px] font-black text-emerald-500 uppercase tracking-widest mb-1">已盤點</div>
                  <div className="text-lg font-black text-emerald-700">{activeStocktake.summary?.countedCount || 0}</div>
                </div>
                <div className="p-3 bg-amber-50 rounded-2xl">
                  <div className="text-[9px] font-black text-amber-500 uppercase tracking-widest mb-1">未盤點</div>
                  <div className="text-lg font-black text-amber-700">{activeStocktake.summary?.pendingCount || 0}</div>
                </div>
                <div className="p-3 bg-rose-50 rounded-2xl">
                  <div className="text-[9px] font-black text-rose-500 uppercase tracking-widest mb-1">差異項</div>
                  <div className="text-lg font-black text-rose-700">{activeStocktake.summary?.differenceCount || 0}</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setActiveStocktake(null)}
                  className="px-4 py-3 bg-slate-100 rounded-2xl font-black text-[10px] uppercase tracking-widest text-slate-500"
                >
                  取消
                </button>
                <button
                  onClick={handleCompleteStocktake}
                  className="px-4 py-3 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest"
                >
                  完成盤點
                </button>
              </div>
            </div>
            <div className="space-y-3">
              {activeStocktake.items.map((item: any) => (
                <div key={item.inventoryId} className="p-4 bg-slate-50 rounded-2xl grid grid-cols-1 xl:grid-cols-4 gap-3 items-center">
                  <div>
                    <div className="text-sm font-black text-slate-900">{item.itemName}</div>
                    <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">系統庫存 {item.systemQuantity}</div>
                  </div>
                  <div className="p-3 bg-white rounded-xl">
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">實盤數</div>
                    <input
                      type="number"
                      min="0"
                      value={item.countedQuantity ?? ''}
                      onChange={e => handleStocktakeCountChange(item.inventoryId, e.target.value)}
                      className="w-full outline-none font-black text-slate-900 bg-transparent"
                    />
                  </div>
                  <div className="p-3 bg-white rounded-xl">
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">差異</div>
                    <div className={cn('font-black', Number(item.difference || 0) === 0 ? 'text-slate-900' : Number(item.difference || 0) > 0 ? 'text-emerald-600' : 'text-rose-600')}>
                      {item.difference === null ? '未輸入' : `${item.difference > 0 ? '+' : ''}${item.difference}`}
                    </div>
                  </div>
                  <div className="text-[10px] font-bold text-slate-400">
                    {item.difference === null ? '請輸入實盤數後再完成盤點。' : item.difference === 0 ? '與系統庫存一致。' : '完成盤點後將自動調整庫存。'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {scopedInventory.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center opacity-20 text-slate-400 gap-4">
            <Plus size={48}/>
            <p className="text-[10px] font-black uppercase tracking-[0.3em]">No inventory items</p>
          </div>
        ) : (
          scopedInventory.map((item: any) => (
            <div key={item.id} className="p-6 bg-white rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center justify-between">
              <div>
                <div className="font-black text-sm text-slate-800">{item.name}</div>
                <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">SKU: {item.sku}</div>
                {canAdjustInventory && (
                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={() => openOperationModal('IN', item)}
                      className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase tracking-widest"
                    >
                      入庫
                    </button>
                    <button
                      onClick={() => openOperationModal('OUT', item)}
                      className="px-3 py-2 rounded-xl bg-amber-50 text-amber-600 text-[10px] font-black uppercase tracking-widest"
                    >
                      出庫
                    </button>
                    <button
                      onClick={() => openOperationModal('LOSS', item)}
                      className="px-3 py-2 rounded-xl bg-rose-50 text-rose-600 text-[10px] font-black uppercase tracking-widest"
                    >
                      損耗
                    </button>
                  </div>
                )}
              </div>
              <div className="text-right">
                <div className={cn("text-xl font-black font-mono", item.stock <= item.alertLevel ? "text-rose-500" : "text-slate-900")}>
                  {item.stock} <span className="text-[10px] uppercase font-sans opacity-40">PCS</span>
                </div>
                <div className="text-[8px] font-black text-slate-400 mt-1 uppercase tracking-widest">Alert: {item.alertLevel}</div>
                <div className="text-[9px] font-bold text-slate-400 mt-3">當前分店：{currentStore?.name || '未選擇'}</div>
              </div>
            </div>
          ))
        )}

        <div className="pt-4 space-y-4">
          <div className="flex items-center justify-between gap-3 px-1">
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">補貨預警</div>
            {canAdjustInventory && (
              <button
                onClick={() => handleStartRestockPurchase(selectedAlertRows)}
                className="px-4 py-3 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest"
              >
                建立補貨採購
              </button>
            )}
          </div>

          <div className="p-4 bg-white rounded-2xl border border-slate-100 flex items-center justify-between gap-4">
            <div>
              <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">補貨摘要</div>
              <div className="text-sm font-black text-slate-900">已選 {selectedRestockCount} 項，合計 {selectedRestockQuantity}</div>
            </div>
            <div className="text-[10px] font-bold text-slate-400">當前分店：{currentStore?.name || '未選擇'}</div>
          </div>

          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            <div className="p-4 bg-rose-50 rounded-2xl border border-rose-100">
              <div className="text-[9px] font-black text-rose-400 uppercase tracking-widest mb-2">緊急</div>
              <div className="text-2xl font-black text-rose-600">{restockData.summary.urgentCount}</div>
            </div>
            <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100">
              <div className="text-[9px] font-black text-amber-400 uppercase tracking-widest mb-2">注意</div>
              <div className="text-2xl font-black text-amber-600">{restockData.summary.warningCount}</div>
            </div>
            <div className="p-4 bg-sky-50 rounded-2xl border border-sky-100">
              <div className="text-[9px] font-black text-sky-400 uppercase tracking-widest mb-2">觀察</div>
              <div className="text-2xl font-black text-sky-600">{restockData.summary.watchCount}</div>
            </div>
            <div className="p-4 bg-slate-100 rounded-2xl border border-slate-200">
              <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">建議總補貨</div>
              <div className="text-2xl font-black text-slate-900">{restockData.summary.totalRecommendedQuantity}</div>
            </div>
          </div>

          <div className="space-y-3">
            {restockData.alerts.length === 0 ? (
              <div className="p-5 bg-white rounded-2xl border border-slate-100 text-xs text-slate-400">
                目前沒有低庫存或缺貨商品。
              </div>
            ) : (
              restockData.alerts.map((alert: any) => (
                <div key={alert.inventoryId} className="p-4 bg-white rounded-2xl border border-slate-100 grid grid-cols-1 xl:grid-cols-[32px_1.1fr_96px_96px_120px_120px_110px] gap-3 items-center">
                  <label className="flex items-center justify-center">
                    <input
                      type="checkbox"
                      checked={selectedRestockItems[alert.inventoryId] !== undefined}
                      onChange={() => toggleRestockSelection(alert)}
                      className="h-4 w-4 rounded border-slate-300"
                    />
                  </label>
                  <div>
                    <div className="text-sm font-black text-slate-900">{alert.itemName}</div>
                    <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">{alert.sku}</div>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">現庫存</div>
                    <div className="font-black text-slate-900">{alert.stock}</div>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">預警位</div>
                    <div className="font-black text-slate-900">{alert.alertLevel}</div>
                  </div>
                  <div className="space-y-2">
                    <div
                      className={cn(
                        'inline-flex px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest border',
                        alert.severity === '緊急'
                          ? 'bg-rose-50 text-rose-600 border-rose-100'
                          : alert.severity === '注意'
                            ? 'bg-amber-50 text-amber-600 border-amber-100'
                            : 'bg-sky-50 text-sky-600 border-sky-100'
                      )}
                    >
                      {alert.severity}
                    </div>
                    <div className="text-[10px] font-bold text-slate-400">
                      {alert.severity} · 建議補貨 {alert.recommendedQuantity}
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">本次補貨</div>
                    <input
                      type="number"
                      min="0"
                      value={selectedRestockItems[alert.inventoryId] ?? alert.recommendedQuantity}
                      onChange={e => updateRestockQuantity(alert.inventoryId, e.target.value)}
                      className="w-full bg-transparent outline-none font-black text-slate-900"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      onClick={() =>
                        handleStartRestockPurchase([
                          {
                            ...alert,
                            selectedQuantity: selectedRestockItems[alert.inventoryId] ?? alert.recommendedQuantity
                          }
                        ])
                      }
                      className="px-3 py-2 rounded-xl bg-sky-50 text-sky-600 text-[10px] font-black uppercase tracking-widest"
                    >
                      補貨採購
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="pt-4">
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 px-1">最近採購單</div>
          <div className="space-y-3">
            {scopedPurchaseOrders.length === 0 ? (
              <div className="p-5 bg-white rounded-2xl border border-slate-100 text-xs text-slate-400">
                目前沒有採購單。
              </div>
            ) : (
              scopedPurchaseOrders.map((order: any) => {
                const summary = order.items.reduce(
                  (acc: any, item: any) => ({
                    ordered: acc.ordered + Number(item.orderedQuantity || 0),
                    received: acc.received + Number(item.receivedQuantity || 0)
                  }),
                  { ordered: 0, received: 0 }
                );

                return (
                  <div key={order.id} className="p-4 bg-white rounded-2xl border border-slate-100 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-black text-slate-900">{order.orderNumber}</div>
                      <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                        {order.supplierName || '未指定供應商'} · {order.items.length} 項商品
                      </div>
                      <div className="text-[10px] font-medium text-slate-500 mt-2">
                        已收 {summary.received} / 採購 {summary.ordered} · 待收 {summary.ordered - summary.received}
                      </div>
                    </div>
                    <div className="text-right">
                      <div
                        className={cn(
                          'inline-flex px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest border',
                          order.status === 'RECEIVED'
                            ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                            : order.status === 'PARTIAL'
                              ? 'bg-amber-50 text-amber-600 border-amber-100'
                              : 'bg-slate-100 text-slate-500 border-slate-200'
                        )}
                      >
                        {getPurchaseStatusCopy(order.status)}
                      </div>
                      <div className="text-[8px] font-bold text-slate-300 mt-2">
                        {new Date(order.createdAt).toLocaleString()}
                      </div>
                      {canAdjustInventory && order.status !== 'RECEIVED' && (
                        <button
                          onClick={() => openReceiving(order)}
                          className="mt-3 px-3 py-2 rounded-xl bg-sky-50 text-sky-600 text-[10px] font-black uppercase tracking-widest"
                        >
                          收貨
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="pt-4">
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 px-1">最近收貨</div>
          <div className="space-y-3">
            {scopedPurchaseReceipts.length === 0 ? (
              <div className="p-5 bg-white rounded-2xl border border-slate-100 text-xs text-slate-400">
                目前沒有收貨紀錄。
              </div>
            ) : (
              scopedPurchaseReceipts.map((receipt: any) => {
                const activeLineCount = Number(receipt.summary?.activeLineCount || 0);
                const totalQuantity = Number(receipt.summary?.totalReceivedQuantity || 0);

                return (
                  <div key={receipt.id} className="p-4 bg-white rounded-2xl border border-slate-100 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-black text-slate-900">{receipt.supplierName || '未指定供應商'}</div>
                      <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                        收貨單 {receipt.purchaseOrderId} · {activeLineCount} 項商品
                      </div>
                      <div className="text-[10px] font-medium text-slate-500 mt-2">
                        本次收貨總數 {totalQuantity}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[9px] font-black text-violet-600 uppercase tracking-widest">收貨人 {receipt.receivedByUserName}</div>
                      <div className="text-[8px] font-bold text-slate-300 mt-1">{new Date(receipt.receivedAt).toLocaleString()}</div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="pt-4">
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 px-1">盤點結果</div>
          <div className="space-y-3">
            {scopedStocktakes.length === 0 ? (
              <div className="p-5 bg-white rounded-2xl border border-slate-100 text-xs text-slate-400">
                目前沒有盤點紀錄。
              </div>
            ) : (
              scopedStocktakes.map((stocktake: any) => {
                const adjustmentCount = (stocktake.items || []).filter((item: any) => Number(item.difference || 0) !== 0).length;
                return (
                  <div key={stocktake.id} className="p-4 bg-white rounded-2xl border border-slate-100 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-black text-slate-900">{stocktake.name}</div>
                      <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                        {stocktake.status} · 已盤 {stocktake.summary?.countedCount || 0} · 未盤 {stocktake.summary?.pendingCount || 0} · 差異 {adjustmentCount} 項
                      </div>
                    </div>
                    <div className="text-[10px] font-bold text-slate-300">
                      {new Date(stocktake.completedAt || stocktake.createdAt).toLocaleString()}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="pt-4">
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 px-1">最近異動</div>
          <div className="space-y-3">
            {recentOperationMovements.length === 0 ? (
              <div className="p-5 bg-white rounded-2xl border border-slate-100 text-xs text-slate-400">
                {getEmptyStateCopy('no_recent_movements')}
              </div>
            ) : (
              recentOperationMovements.map((movement: any) => {
                const movementTypeLabel =
                  movement.type === 'IN'
                    ? '入庫'
                    : movement.type === 'OUT'
                      ? '出庫'
                      : movement.type === 'PURCHASE_IN'
                        ? '採購入庫'
                        : '損耗';

                return (
                  <div key={movement.id} className="p-4 bg-white rounded-2xl border border-slate-100 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-black text-slate-800">{movement.item_name || movement.item_id}</div>
                      <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                        {movementTypeLabel} · {movement.before} → {movement.after} · Δ {movement.delta > 0 ? '+' : ''}{movement.delta}
                      </div>
                      {movement.note && <div className="text-[10px] font-medium text-slate-500 mt-2">{movement.note}</div>}
                    </div>
                    <div className="text-right">
                      <div className="text-[9px] font-black text-violet-600 uppercase tracking-widest">{movement.store_name || currentStore?.name}</div>
                      <div className="text-[8px] font-bold text-slate-300 mt-1">{new Date(movement.createdAt).toLocaleString()}</div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showAdd && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-md">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-[3rem] p-10 w-full max-w-sm shadow-2xl">
              <h2 className="text-2xl font-black mb-8 text-slate-800">商品庫存設置</h2>
              <div className="space-y-4 mb-10">
                <input type="text" placeholder="商品名稱" value={editing.name} onChange={e => setEditing({...editing, name: e.target.value})} className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold" />
                <input type="text" placeholder="SKU" value={editing.sku} onChange={e => setEditing({...editing, sku: e.target.value})} className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold" />
                <select
                  value={editing.movementType || 'ADJUST'}
                  onChange={e => setEditing({ ...editing, movementType: e.target.value })}
                  className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-black text-sm"
                >
                  <option value="IN">入庫</option>
                  <option value="OUT">出庫</option>
                  <option value="ADJUST">調整</option>
                  <option value="LOSS">損耗</option>
                </select>
                <div className="grid grid-cols-2 gap-4">
                  <input type="number" placeholder="當前庫存" value={editing.stock} onChange={e => setEditing({...editing, stock: parseInt(e.target.value)})} className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold" />
                  <input type="number" placeholder="預警位" value={editing.alertLevel} onChange={e => setEditing({...editing, alertLevel: parseInt(e.target.value)})} className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold" />
                </div>
                <input type="text" placeholder="調整原因 / 備註" value={editing.note || ''} onChange={e => setEditing({...editing, note: e.target.value})} className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <button onClick={() => setShowAdd(false)} className="py-4 bg-slate-100 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500">取消</button>
                <button onClick={handleSave} className="py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest">保存</button>
              </div>
            </motion.div>
          </div>
        )}
        {showSupplierModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-md">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-[3rem] p-10 w-full max-w-sm shadow-2xl">
              <h2 className="text-2xl font-black mb-8 text-slate-800">新增供應商</h2>
              <div className="space-y-4 mb-10">
                <input
                  type="text"
                  placeholder="供應商名稱"
                  value={supplierDraft.name}
                  onChange={e => setSupplierDraft({ ...supplierDraft, name: e.target.value })}
                  className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold"
                />
                <input
                  type="text"
                  placeholder="聯絡人"
                  value={supplierDraft.contactName}
                  onChange={e => setSupplierDraft({ ...supplierDraft, contactName: e.target.value })}
                  className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold"
                />
                <input
                  type="text"
                  placeholder="電話"
                  value={supplierDraft.phone}
                  onChange={e => setSupplierDraft({ ...supplierDraft, phone: e.target.value })}
                  className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold"
                />
                <textarea
                  placeholder="備註（選填）"
                  value={supplierDraft.note}
                  onChange={e => setSupplierDraft({ ...supplierDraft, note: e.target.value })}
                  className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold min-h-28 resize-none"
                />
                <div className="p-4 bg-slate-50 rounded-2xl text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  當前分店：{currentStore?.name || '未選擇'}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <button onClick={() => setShowSupplierModal(false)} className="py-4 bg-slate-100 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500">取消</button>
                <button onClick={handleCreateSupplier} className="py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest">保存</button>
              </div>
            </motion.div>
          </div>
        )}
        {showPurchaseModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-md">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-[3rem] p-10 w-full max-w-2xl shadow-2xl">
              <h2 className="text-2xl font-black mb-8 text-slate-800">建立採購單</h2>
              <div className="space-y-4 mb-10">
                <select
                  value={purchaseDraft.supplierId}
                  onChange={e => setPurchaseDraft({ ...purchaseDraft, supplierId: e.target.value })}
                  className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-black text-sm"
                >
                  <option value="">選擇供應商</option>
                  {scopedSuppliers.map((supplier: any) => (
                    <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
                  ))}
                </select>
                <textarea
                  placeholder="採購備註（選填）"
                  value={purchaseDraft.note}
                  onChange={e => setPurchaseDraft({ ...purchaseDraft, note: e.target.value })}
                  className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold min-h-24 resize-none"
                />
                <div className="space-y-3">
                  {purchaseDraft.lines.map((line: any, index: number) => (
                    <div key={`${index}-${line.inventoryId}`} className="space-y-2">
                      <div className="grid grid-cols-[1fr_140px_56px] gap-3 items-center">
                        <select
                          value={line.inventoryId}
                          onChange={e => handlePurchaseLineChange(index, 'inventoryId', e.target.value)}
                          className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-black text-sm"
                        >
                          <option value="">選擇商品</option>
                          {scopedInventory.map((item: any) => (
                            <option key={item.id} value={item.id}>{item.name} · {item.sku}</option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min="1"
                          value={line.orderedQuantity}
                          onChange={e => handlePurchaseLineChange(index, 'orderedQuantity', e.target.value)}
                          className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold"
                        />
                        <button
                          onClick={() => handleRemovePurchaseLine(index)}
                          className="h-14 w-14 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                      {line.inventoryId && (() => {
                        const inventoryItem = scopedInventory.find((item: any) => item.id === line.inventoryId);
                        if (!inventoryItem) return null;
                        return (
                          <div className="p-3 bg-slate-50 rounded-2xl text-[10px] font-bold text-slate-500">
                            現庫存 {inventoryItem.stock} · 預警位 {inventoryItem.alertLevel}
                          </div>
                        );
                      })()}
                    </div>
                  ))}
                </div>
                <button
                  onClick={handleAddPurchaseLine}
                  className="w-full py-4 bg-slate-100 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500"
                >
                  新增商品行
                </button>
                <div className="p-4 bg-slate-50 rounded-2xl text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  供應商 {scopedSuppliers.length} 家 · 可採購商品 {scopedInventory.length} 項 · 收貨紀錄 {scopedPurchaseReceipts.length} 筆
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <button onClick={() => setShowPurchaseModal(false)} className="py-4 bg-slate-100 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500">取消</button>
                <button onClick={handleCreatePurchaseOrder} className="py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest">建立</button>
              </div>
            </motion.div>
          </div>
        )}
        {receivingOrderId && (() => {
          const activeOrder = purchaseOrders.find((row: any) => row.id === receivingOrderId);
          if (!activeOrder) return null;

          return (
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-md">
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-[3rem] p-10 w-full max-w-3xl shadow-2xl">
                <h2 className="text-2xl font-black mb-3 text-slate-800">採購收貨</h2>
                <div className="text-sm font-bold text-slate-500 mb-8">
                  {activeOrder.orderNumber} · {activeOrder.supplierName || '未指定供應商'}
                </div>
                <div className="grid grid-cols-3 gap-3 mb-6">
                  <div className="p-4 bg-slate-50 rounded-2xl">
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">採購單號</div>
                    <div className="font-black text-slate-900">{activeOrder.orderNumber}</div>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl">
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">供應商</div>
                    <div className="font-black text-slate-900">{activeOrder.supplierName || '未指定供應商'}</div>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl">
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">待收商品數</div>
                    <div className="font-black text-slate-900">
                      {activeOrder.items.filter((item: any) => Number(item.pendingQuantity || 0) > 0).length}
                    </div>
                  </div>
                </div>
                <div className="space-y-3 mb-10">
                  {activeOrder.items.map((item: any) => (
                    <div key={item.inventoryId} className="p-4 bg-slate-50 rounded-2xl grid grid-cols-1 xl:grid-cols-[1.2fr_100px_100px_120px_120px] gap-3 items-center">
                      <div>
                        <div className="text-sm font-black text-slate-900">{item.itemName}</div>
                        <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">{item.sku}</div>
                      </div>
                      <div className="p-3 bg-white rounded-xl">
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">採購</div>
                        <div className="font-black text-slate-900">{item.orderedQuantity}</div>
                      </div>
                      <div className="p-3 bg-white rounded-xl">
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">已收</div>
                        <div className="font-black text-slate-900">{item.receivedQuantity}</div>
                      </div>
                      <input
                        type="number"
                        min="0"
                        value={receivingLines[item.inventoryId] ?? 0}
                        onChange={e => setReceivingLines((prev: any) => ({ ...prev, [item.inventoryId]: Number(e.target.value || 0) }))}
                        className="w-full p-4 bg-white rounded-2xl outline-none font-bold"
                      />
                      <div className="p-3 bg-white rounded-xl">
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">待收</div>
                        <div className="font-black text-slate-900">{item.pendingQuantity}</div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => {
                      setReceivingOrderId(null);
                      setReceivingLines({});
                    }}
                    className="py-4 bg-slate-100 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500"
                  >
                    取消
                  </button>
                  <button onClick={handleSubmitReceipt} className="py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest">
                    提交收貨
                  </button>
                </div>
              </motion.div>
            </div>
          );
        })()}
        {operationModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-md">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-[3rem] p-10 w-full max-w-sm shadow-2xl">
              <h2 className="text-2xl font-black mb-3 text-slate-800">
                {operationModal.type === 'IN' ? '商品入庫' : operationModal.type === 'OUT' ? '商品出庫' : '商品損耗'}
              </h2>
              <div className="text-sm font-bold text-slate-500 mb-8">{operationModal.item.name}</div>
              <div className="space-y-4 mb-10">
                <div className="p-4 bg-slate-50 rounded-2xl">
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">目前庫存</div>
                  <div className="text-2xl font-black text-slate-900">{operationModal.item.stock}</div>
                </div>
                <div className="p-4 bg-emerald-50 rounded-2xl">
                  <div className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-2">變動後庫存</div>
                  <div className={cn("text-2xl font-black", projectedStock < 0 ? 'text-rose-600' : 'text-emerald-700')}>
                    {projectedStock}
                  </div>
                </div>
                <input
                  type="number"
                  min="1"
                  placeholder="數量"
                  value={operationQuantity}
                  onChange={e => setOperationQuantity(parseInt(e.target.value || '0', 10))}
                  className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold"
                />
                <textarea
                  placeholder={operationModal.type === 'LOSS' ? '請填寫損耗原因' : '備註（選填）'}
                  value={operationNote}
                  onChange={e => setOperationNote(e.target.value)}
                  className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold min-h-28 resize-none"
                />
                <div className="text-[10px] font-bold text-slate-400">當前分店：{currentStore?.name || '未選擇'}</div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <button onClick={closeOperationModal} className="py-4 bg-slate-100 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500">取消</button>
                <button onClick={handleInventoryOperationSubmit} className="py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest">提交</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const MarketingView = ({ coupons, setCoupons }: any) => {
  const [showAdd, setShowAdd] = useState(false);
  const [newCoupon, setNewCoupon] = useState({ code: '', type: 'PERCENT', value: 10, minSpend: 100 });
  const couponSummary = {
    total: coupons.length,
    percent: coupons.filter((c: any) => c.type === 'PERCENT').length,
    fixed: coupons.filter((c: any) => c.type === 'FIXED').length,
    usage: coupons.reduce((sum: number, c: any) => sum + Number(c.usageCount || 0), 0)
  };

  const handleSave = () => {
    if (!newCoupon.code) return;
    setCoupons(prev => [...prev, { ...newCoupon, id: Date.now().toString(), usageCount: 0 }]);
    setShowAdd(false);
    setNewCoupon({ code: '', type: 'PERCENT', value: 10, minSpend: 100 });
  };

  return (
    <div className="p-5 flex flex-col h-full bg-slate-50">
      <div className="flex items-center justify-between mb-8 px-2">
        <h1 className="text-xl font-black">促銷工具 (MARKETING)</h1>
        <button onClick={() => setShowAdd(true)} className="p-4 bg-violet-600 text-white rounded-2xl shadow-xl shadow-violet-100"><Plus size={20}/></button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">活動總數</div>
            <div className="text-2xl font-black text-slate-900">{couponSummary.total}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">百分比券</div>
            <div className="text-2xl font-black text-violet-600">{couponSummary.percent}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">固定金額券</div>
            <div className="text-2xl font-black text-emerald-600">{couponSummary.fixed}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">累計使用</div>
            <div className="text-2xl font-black text-amber-600">{couponSummary.usage}</div>
          </div>
        </div>

        {coupons.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center opacity-20 text-slate-400 gap-4">
            <Plus size={48}/>
            <p className="text-[10px] font-black uppercase tracking-[0.3em]">目前沒有可用促銷活動</p>
          </div>
        ) : (
          coupons.map((c: any) => (
            <div key={c.id} className="p-8 bg-white rounded-[3rem] border border-slate-100 shadow-sm relative overflow-hidden">
               <div className="absolute top-0 right-0 w-32 h-32 bg-violet-50 rounded-bl-full -mr-10 -mt-10 flex items-center justify-center">
                  <div className="text-xl font-black text-violet-500 mr-4 mt-6">
                    {c.type === 'PERCENT' ? `${c.value}%` : `RM${c.value}`}
                  </div>
               </div>
               <div className="relative z-10">
                  <div className="text-[9px] font-black opacity-30 uppercase tracking-[0.2em] mb-1">優惠券代碼</div>
                  <div className="text-xl font-black font-mono text-slate-800 mb-4">{c.code}</div>
                  <div className="flex gap-4 flex-wrap">
                    <div className="px-3 py-1 bg-slate-50 rounded-lg text-[8px] font-black uppercase tracking-widest text-slate-400">最低消費 RM{c.minSpend}</div>
                    <div className="px-3 py-1 bg-emerald-50 rounded-lg text-[8px] font-black uppercase tracking-widest text-emerald-500">已使用 {c.usageCount}</div>
                    <div className="px-3 py-1 bg-violet-50 rounded-lg text-[8px] font-black uppercase tracking-widest text-violet-500">{c.type === 'PERCENT' ? '百分比優惠' : '固定金額優惠'}</div>
                  </div>
               </div>
            </div>
          ))
        )}
      </div>

      <AnimatePresence>
        {showAdd && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-md">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-[3rem] p-10 w-full max-w-sm shadow-2xl">
              <h2 className="text-2xl font-black mb-8 text-slate-800 italic underline">新增優惠券</h2>
              <div className="space-y-4 mb-10">
                <input type="text" placeholder="COUPON CODE (e.g. WELCOME10)" value={newCoupon.code} onChange={e => setNewCoupon({...newCoupon, code: e.target.value.toUpperCase()})} className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-black text-sm tracking-widest" />
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => setNewCoupon({...newCoupon, type: 'PERCENT'})} className={cn("p-4 rounded-xl font-black text-[10px] uppercase tracking-widest", newCoupon.type === 'PERCENT' ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-400")}>百分比 %</button>
                  <button onClick={() => setNewCoupon({...newCoupon, type: 'FIXED'})} className={cn("p-4 rounded-xl font-black text-[10px] uppercase tracking-widest", newCoupon.type === 'FIXED' ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-400")}>固定金額 RM</button>
                </div>
                <input type="number" placeholder="優惠數值" value={newCoupon.value} onChange={e => setNewCoupon({...newCoupon, value: parseFloat(e.target.value)})} className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold" />
                <input type="number" placeholder="最低消費要求" value={newCoupon.minSpend} onChange={e => setNewCoupon({...newCoupon, minSpend: parseFloat(e.target.value)})} className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <button onClick={() => setShowAdd(false)} className="py-4 bg-slate-100 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500">取消</button>
                <button onClick={handleSave} className="py-4 bg-violet-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest">發布活動</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const AuditLogView = ({ logs }: any) => {
  return (
    <div className="p-5 flex flex-col h-full bg-slate-50">
      <div className="flex items-center justify-between mb-8 px-2">
        <h1 className="text-xl font-black">系統安全審計 (AUDIT LOGS)</h1>
        <div className="text-[10px] font-black opacity-30 uppercase tracking-widest italic font-mono">NON-DELETABLE RECORDS</div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3">
        {logs.map((log: any) => (
          <div key={log.id} className="p-5 bg-white rounded-2xl border border-slate-100 flex items-start justify-between shadow-sm">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center shrink-0">
                <ShieldCheck size={20} className="text-slate-300"/>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-black uppercase text-slate-800">{log.userName}</span>
                  <span className="px-1.5 py-0.5 bg-slate-100 rounded text-[7px] font-black text-slate-400 uppercase tracking-tighter">{log.action}</span>
                </div>
                <div className="text-[11px] font-medium text-slate-500">{log.targetType}: {log.targetId}</div>
                {log.details && <div className="text-[9px] font-mono text-slate-400 mt-1">{JSON.stringify(log.details)}</div>}
              </div>
            </div>
            <div className="text-[8px] font-black text-slate-300 uppercase tracking-widest">{new Date(log.createdAt).toLocaleString()}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const SettingsView = ({ taxRate, setTaxRate, items, setItems, staff, setStaff }: any) => {
  const {
    setView,
    currentStore,
    stores,
    setStores,
    setCurrentStore,
    setOverlay,
    currentUser,
    subscriptionInfo,
    subscriptionPolicy,
    setSubscriptionInfo,
    setSubscriptionPolicy,
    setRooms,
    schedulingDefaultView,
    setSchedulingDefaultView
  } = usePos();
  const [showTaxKeypad, setShowTaxKeypad] = useState(false);
  const [taxValue, setTaxValue] = useState((taxRate * 100).toString());
  const [tab, setTab] = useState('main');
  const [taxSummary, setTaxSummary] = useState<any>(null);
  const [einvoicePreview, setEinvoicePreview] = useState<any[]>([]);
  const [trialBillingSource, setTrialBillingSource] = useState<'google_play' | 'card_gateway'>('google_play');
  const [trialCardRef, setTrialCardRef] = useState('');
  const [newStoreName, setNewStoreName] = useState('');
  const [newStoreCode, setNewStoreCode] = useState('');
  const subscriptionBadge = getSubscriptionBadge(subscriptionInfo || { plan_code: 'FREE', tax_addon_enabled: 0 });
  const subscriptionLines = getSubscriptionLimitsCopy(subscriptionPolicy || { historyDays: 30, canExport: false, canUseTaxReports: false });
  const canCloseShift = canPerformAction(currentUser?.role, 'shift.close');
  const allowStoreSwitch = canSwitchStore(currentUser?.role);
  const canManageHqSettings = canManageHeadOfficeSettings(currentUser?.role);
  const visibleTabs = getVisibleSettingsTabs(currentUser?.role);

  const handleTaxConfirm = () => {
    setTaxRate(parseFloat(taxValue) / 100);
    setShowTaxKeypad(false);
  };

  const modules = [
    { id: 'POS', label: '收銀台', sub: 'POS TERMINAL', icon: <ShoppingCart />, color: 'bg-violet-50 text-violet-600', view: 'POS' },
    { id: 'ROOMS', label: '房管監控', sub: 'ROOM MONITOR', icon: <Bed />, color: 'bg-blue-50 text-blue-600', view: 'ROOM' },
    { id: 'HISTORY', label: '訂單歷史', sub: 'ORDER HISTORY', icon: <History />, color: 'bg-emerald-50 text-emerald-600', view: 'RESIT' },
    { id: 'REPORTS', label: '數據看板', sub: 'REPORTS & ANALYTICS', icon: <TrendingUp />, color: 'bg-amber-50 text-amber-600', view: 'DASHBOARD' },
    { id: 'ACCOUNTING', label: '財務對賬', sub: 'RECONCILIATION', icon: <DollarSign />, color: 'bg-rose-50 text-rose-600', view: 'CASH' },
    { id: 'CUSTOMERS', label: '會員管理', sub: 'VIP MEMBERS', icon: <Users />, color: 'bg-indigo-50 text-indigo-600', view: 'CUSTOMER' },
    { id: 'MENU', label: '服務項目', sub: 'MENU SERVICES', icon: <Tags />, color: 'bg-orange-50 text-orange-600', view: 'MENU' },
    { id: 'APPT', label: '預約排程', sub: 'APPOINTMENTS', icon: <Calendar />, color: 'bg-teal-50 text-teal-600', view: 'APPT' },
    { id: 'STAFF', label: '技師管理', sub: 'STAFF ROSTER', icon: <UserPlus />, color: 'bg-pink-50 text-pink-600', view: 'STAFF' },
    { id: 'COMM', label: '佣金管理', sub: 'COMMISSION RULES', icon: <Award />, color: 'bg-yellow-50 text-yellow-600', view: 'COMMISSION' },
    { id: 'AUDIT', label: '審核中心', sub: 'VOUCHER APPROVAL', icon: <ShieldCheck />, color: 'bg-slate-100 text-slate-600', view: 'APPROVAL' },
    { id: 'SYSTEM', label: '系統設定', sub: 'STORE CONFIG', icon: <Settings />, color: 'bg-purple-50 text-purple-600', view: 'SETTINGS' },
  ];

  return (
    <div className="p-8 pb-32 bg-slate-50 min-h-full">
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">當前分店</div>
            <div className="text-lg font-black text-slate-900">{currentStore?.name || '未選擇'}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">目前方案</div>
            <div className="inline-flex px-3 py-1 rounded-2xl bg-slate-900 text-white text-[9px] font-black uppercase tracking-widest">{subscriptionBadge.label}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">稅率</div>
            <div className="text-2xl font-black text-slate-900">{parseFloat(taxValue || '0').toFixed(1)}%</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">分店切換</div>
            <div className={cn('text-sm font-black', allowStoreSwitch ? 'text-emerald-600' : 'text-amber-600')}>
              {allowStoreSwitch ? '可切換分店' : '已綁定門店'}
            </div>
          </div>
        </div>

        <div className="flex bg-slate-200/50 p-1 rounded-2xl w-fit">
          {visibleTabs.includes('main') && <button onClick={() => setTab('main')} className={cn("px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all", tab === 'main' ? "bg-white text-slate-900 shadow-sm" : "text-slate-400")}>主選單</button>}
          {visibleTabs.includes('shop') && <button onClick={() => setTab('shop')} className={cn("px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all", tab === 'shop' ? "bg-white text-slate-900 shadow-sm" : "text-slate-400")}>店鋪資訊</button>}
          {visibleTabs.includes('payouts') && <button onClick={() => setTab('payouts')} className={cn("px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all", tab === 'payouts' ? "bg-white text-slate-900 shadow-sm" : "text-slate-400")}>支付通道</button>}
          {visibleTabs.includes('receipt') && <button onClick={() => setTab('receipt')} className={cn("px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all", tab === 'receipt' ? "bg-white text-slate-900 shadow-sm" : "text-slate-400")}>小票預覽</button>}
          {visibleTabs.includes('billing') && <button onClick={() => setTab('billing')} className={cn("px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all", tab === 'billing' ? "bg-white text-slate-900 shadow-sm" : "text-slate-400")}>訂閱方案</button>}
          {visibleTabs.includes('tax') && <button onClick={() => setTab('tax')} className={cn("px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all", tab === 'tax' ? "bg-white text-slate-900 shadow-sm" : "text-slate-400")}>稅務 / E-Invoice</button>}
        </div>

        {tab === 'main' && (
          <>
            <div className="bg-white rounded-[3.5rem] border border-slate-100 shadow-sm p-8">
              <div className="flex items-center justify-between gap-8">
                <div>
                  <h3 className="text-xl font-black text-slate-800">排班預設入口</h3>
                  <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] mt-2">
                    SCHEDULING DEFAULT ENTRYPOINT
                  </p>
                </div>
                <div className="w-full max-w-sm">
                  <select
                    value={schedulingDefaultView}
                    onChange={e =>
                      setSchedulingDefaultView(
                        e.target.value === 'STAFF'
                          ? 'STAFF'
                          : e.target.value === 'DASHBOARD'
                            ? 'DASHBOARD'
                            : 'APPT'
                      )
                    }
                    className="w-full bg-slate-50 p-4 rounded-2xl outline-none font-black text-xs"
                  >
                    <option value="APPT">預約排程</option>
                    <option value="STAFF">技師值班</option>
                    <option value="DASHBOARD">店經理排班板</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-6">
              {modules.map((m) => (
                <motion.button
                  key={m.id}
                  whileHover={{ y: -5, scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() =>
                    setView(
                      m.view === 'APPT'
                        ? schedulingDefaultView
                        : m.view
                    )
                  }
                  className="bg-white p-8 rounded-[4rem] border border-slate-100 shadow-sm flex flex-col items-center text-center space-y-6 hover:shadow-xl hover:shadow-slate-200 transition-all"
                >
                  <div className={cn("w-20 h-20 rounded-[2.5rem] flex items-center justify-center shadow-inner", m.color)}>
                    {React.cloneElement(m.icon as React.ReactElement, { size: 36 })}
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-slate-800">{m.label}</h3>
                    <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest mt-1 tracking-tighter">{m.sub}</p>
                  </div>
                </motion.button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-8 pt-8">
              <div className="p-10 bg-white border border-slate-100 rounded-[4rem] shadow-sm flex flex-col justify-between h-64">
                <div>
                  <h4 className="text-xl font-black text-slate-800">目前方案</h4>
                  <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] mt-2">SUBSCRIPTION STATUS</p>
                </div>
                <div className="space-y-4">
                  <div className="inline-flex px-4 py-2 rounded-2xl bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest">
                    {subscriptionBadge.label}
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <div className={cn('px-3 py-1 rounded-2xl text-[9px] font-black uppercase tracking-widest', subscriptionPolicy?.canExport ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500')}>
                      {subscriptionPolicy?.canExport ? '可導出' : '不可導出'}
                    </div>
                    <div className={cn('px-3 py-1 rounded-2xl text-[9px] font-black uppercase tracking-widest', subscriptionPolicy?.canUseTaxReports ? 'bg-violet-50 text-violet-700' : 'bg-slate-100 text-slate-500')}>
                      {subscriptionPolicy?.canUseTaxReports ? '稅務報表可用' : '稅務報表未啟用'}
                    </div>
                  </div>
                  <div className="space-y-1">
                    {subscriptionLines.map((line, idx) => (
                      <div key={idx} className="text-[10px] font-bold text-slate-500">{line}</div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="p-10 bg-slate-900 text-white rounded-[4rem] shadow-2xl relative overflow-hidden flex flex-col justify-between h-64">
                <div className="relative z-10">
                  <h4 className="text-xl font-black">收銀班次清算</h4>
                  <p className="text-[10px] font-black opacity-40 uppercase tracking-[0.2em] mt-2 italic">SHIFT CLOSURE & DROP</p>
                </div>
                <div className="relative z-10 flex items-center gap-6">
                  <button onClick={() => canCloseShift ? setOverlay('SHIFT') : alert('你的角色不能關班。')} className={cn("px-8 py-4 rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-xl", canCloseShift ? "bg-white text-slate-900" : "bg-slate-200 text-slate-400 cursor-not-allowed")}>清機交班 (CLOSE SHIFT)</button>
                  <div className="text-[9px] font-bold opacity-30 uppercase tracking-widest">Last closure: yesterday 23:59</div>
                </div>
                <TrendingUp size={120} className="absolute -right-8 -bottom-8 opacity-10 rotate-12" />
              </div>
              <div className="p-10 bg-white border border-slate-100 rounded-[4rem] shadow-sm flex flex-col justify-between h-64">
                <div>
                  <h4 className="text-xl font-black text-slate-800">稅率與法規設定</h4>
                  <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] mt-2">TAXATION & COMPLIANCE</p>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-4xl font-black font-mono tracking-tighter">{taxValue}<span className="text-lg opacity-20 ml-1">%</span></span>
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mt-1">SST (Service Tax)</p>
                  </div>
                  <button 
                    onClick={() => canManageHqSettings ? setShowTaxKeypad(true) : alert('目前角色不可修改總部級設定。')}
                    className={cn("px-6 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl active:scale-95 transition-all", canManageHqSettings ? "bg-slate-900 text-white" : "bg-slate-200 text-slate-400 cursor-not-allowed")}
                  >
                    修改稅率 (CHANGE)
                  </button>
                </div>
              </div>
            </div>
          </>
        )}

         {tab === 'shop' && (
           <div className="space-y-6">
              <div className="bg-white p-8 rounded-[3.5rem] border border-slate-100 shadow-sm space-y-8">
                 <div className="flex items-center justify-between p-4 bg-slate-50 rounded-3xl">
                    <div>
                        <div className="text-[9px] font-black opacity-30 uppercase tracking-[0.2em] mb-1">Current Store Selective</div>
                        <div className="font-black text-sm text-slate-800">{currentStore.name}</div>
                    </div>
                    <select disabled={!allowStoreSwitch} value={currentStore.id} onChange={e => allowStoreSwitch && setCurrentStore(stores.find((s:any)=>s.id===e.target.value))} className={cn("px-4 py-2 rounded-xl text-[10px] font-black border uppercase outline-none", allowStoreSwitch ? "bg-white border-slate-200" : "bg-slate-100 text-slate-400 border-slate-100 cursor-not-allowed")}>
                       {stores.map((s:any) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                 </div>
                 {!allowStoreSwitch && (
                  <div className="text-[9px] font-black text-amber-600 uppercase tracking-widest px-2">目前帳號已綁定門店，不可切換其他分店</div>
                 )}
                 
                 <div className="grid grid-cols-2 gap-6">
                   <div>
                      <label className="text-[10px] font-black opacity-30 uppercase block mb-2 tracking-[0.2em]">稅率 (SST %)</label>
                      <button onClick={() => setShowTaxKeypad(true)} className="w-full text-4xl font-black font-mono text-left py-4 border-b-4 border-slate-50 hover:border-violet-500 transition-all outline-none">
                        {parseFloat(taxValue || '0').toFixed(1)} <span className="text-xl opacity-20">%</span>
                      </button>
                   </div>
                   <div>
                      <label className="text-[10px] font-black opacity-30 uppercase block mb-2 tracking-[0.2em]">店鋪Logo (LOGO)</label>
                      <div className="text-5xl p-2 bg-slate-50 rounded-2xl w-fit">{currentStore.logo}</div>
                   </div>
                 </div>

                 <div className="grid grid-cols-1 gap-6">
                   <div>
                      <label className="text-[10px] font-black opacity-30 uppercase block mb-2 tracking-[0.2em]">店鋪地址 (ADDRESS)</label>
                      <textarea defaultValue={currentStore.address} className="w-full bg-slate-50 p-5 rounded-3xl outline-none font-bold text-sm resize-none h-24" />
                   </div>
                   <div>
                      <label className="text-[10px] font-black opacity-30 uppercase block mb-2 tracking-[0.2em]">SST 註冊號 (SST REG)</label>
                      <input type="text" defaultValue={currentStore.sstReg} className="w-full bg-slate-50 p-5 rounded-3xl outline-none font-mono font-black text-sm" />
                   </div>
                 </div>

                {canManageHqSettings && <div className="p-6 bg-slate-50 rounded-3xl space-y-4">
                  <div>
                    <div className="text-[10px] font-black opacity-30 uppercase tracking-[0.2em] mb-1">新增分店 (ADD STORE)</div>
                    <div className="text-sm font-bold text-slate-500">建立新的門店代碼與名稱，之後可把員工綁到指定分店。此功能屬於總部級設定。</div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <input value={newStoreName} onChange={e => setNewStoreName(e.target.value)} placeholder="分店名稱" className="w-full bg-white p-4 rounded-2xl outline-none font-bold text-sm border border-slate-100" />
                    <input value={newStoreCode} onChange={e => setNewStoreCode(e.target.value.toUpperCase())} placeholder="代碼，例如 PJ" className="w-full bg-white p-4 rounded-2xl outline-none font-black text-sm border border-slate-100 uppercase" />
                  </div>
                  <div className="flex justify-end">
                    <button
                      onClick={async () => {
                        if (!currentUser?.pin || !newStoreName.trim()) return;
                        const resp = await createMerchantStoreApi(currentUser.pin, {
                          name: newStoreName.trim(),
                          code: newStoreCode.trim() || undefined
                        });
                        if (resp?.success) {
                          const nextStores = [...stores, resp.data];
                          setStores(nextStores);
                          setCurrentStore(resp.data);
                          setRooms((prev: any[]) => [...prev, ...createDefaultRoomsForStore(resp.data.id)]);
                          setNewStoreName('');
                          setNewStoreCode('');
                        }
                      }}
                      className="px-6 py-3 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest"
                    >
                      建立分店
                    </button>
                  </div>
                </div>}
              </div>
              <button className="w-full py-5 bg-rose-50 text-rose-500 font-black rounded-[2.5rem] text-xs uppercase tracking-widest border border-rose-100 active:scale-95 transition-all shadow-sm shadow-rose-100/50" onClick={() => { if(confirm('⚠️ 警告：這將會永久刪除本機 IndexedDB 的所有訂單、客源和財務數據。此操作不可逆，確定要清空嗎？')){ localStorage.clear(); window.location.reload(); } }}>系統初始化 (WIPE ALL DATA)</button>
           </div>
         )}



         {tab === 'payouts' && (
           <div className="space-y-6">
              <div className="bg-white p-8 rounded-[3.5rem] border border-slate-100 shadow-sm space-y-8">
                 <h3 className="text-[11px] font-black opacity-30 uppercase tracking-[0.2em]">支付方式與網關 (EXTERNAL PAYMENTS)</h3>
                 <div className="space-y-4">
                    {[
                      { l: 'Touch \'n Go eWallet', i: '🏮', s: 'Connected' },
                      { l: 'GrabPay Business', i: '🟢', s: 'Disconnected' },
                      { l: 'Stripe (Credit Card)', i: '💳', s: 'Active' },
                      { l: 'Maybank QR Pay', i: '🦁', s: 'Maintenance' }
                    ].map((idx, i) => (
                      <div key={i} className="flex items-center justify-between p-6 bg-slate-50 rounded-3xl">
                         <div className="flex items-center gap-4">
                            <div className="text-xl">{idx.i}</div>
                            <div>
                               <div className="text-[11px] font-black text-slate-800">{idx.l}</div>
                               <div className="text-[8px] font-bold text-slate-400 uppercase">{idx.s}</div>
                            </div>
                         </div>
                         <button className="text-[8px] font-black text-violet-600 uppercase tracking-widest border-b border-violet-200">Configure</button>
                      </div>
                    ))}
                 </div>
              </div>
           </div>
         )}

         {tab === 'receipt' && (
           <div className="space-y-6">
              <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-8 max-w-sm mx-auto font-mono text-[10px]">
                 <div className="text-center space-y-1">
                    <div className="text-4xl mb-2">{currentStore.logo}</div>
                    <div className="text-lg font-black uppercase tracking-widest">{currentStore.name}</div>
                    <div className="opacity-50">{currentStore.address}</div>
                    <div className="opacity-50">TEL: {currentStore.phone}</div>
                    <div className="opacity-50 font-black">SST ID: {currentStore.sstReg}</div>
                 </div>
                 <div className="border-t border-dashed pt-4 space-y-2">
                    <div className="flex justify-between"><span>DATE:</span><span>{new Date().toLocaleString()}</span></div>
                    <div className="flex justify-between"><span>VAT #:</span><span>REC-20240429-001</span></div>
                    <div className="flex justify-between"><span>CASHIER:</span><span>ADMINISTRATOR</span></div>
                 </div>
                 <div className="border-t border-dashed pt-4 space-y-1">
                    <div className="flex justify-between font-black uppercase"><span>Item Description</span><span>Amt</span></div>
                    <div className="flex justify-between italic"><span>Traditional Massage 60m</span><span>88.00</span></div>
                    <div className="flex justify-between italic"><span>Reflexology Add-on</span><span>10.00</span></div>
                 </div>
                 <div className="border-t border-dashed pt-4 space-y-2 text-right">
                    <div className="text-xs font-black">SUBTOTAL: RM 98.00</div>
                    <div className="text-xs font-black">SST (6%): RM 5.88</div>
                    <div className="text-lg font-black bg-slate-900 text-white px-2 py-1 inline-block">TOTAL: RM 103.88</div>
                 </div>
                 <div className="text-center pt-8 opacity-40 uppercase tracking-[0.3em] font-black text-[7px]">Thank you for your visit</div>
                 <div className="text-center opacity-40 text-[7px] font-black uppercase tracking-widest pt-1">Software: Ventus Ultra POS V2.0</div>
              </div>
           </div>
         )}

        {tab === 'billing' && (
          <div className="space-y-6">
            <div className="bg-white p-8 rounded-[3.5rem] border border-slate-100 shadow-sm">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-2xl font-black text-slate-800">方案與限制</h3>
                  <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] mt-2">FREE / PRO / ANNUAL / TAX ADD-ON</p>
                </div>
                <div className="px-4 py-2 rounded-2xl bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest">{subscriptionBadge.label}</div>
              </div>
              <div className="space-y-2 mb-6">
                {subscriptionLines.map((line, idx) => (
                  <div key={idx} className="text-[10px] font-bold text-slate-500">{line}</div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-4">
                {[
                  { plan_code: 'FREE', billing_cycle: 'monthly', title: '免費版', note: '30天資料、不可導出' },
                  { plan_code: 'PRO', billing_cycle: 'monthly', title: '專業月費', note: '完整歷史、可導出' },
                  { plan_code: 'ANNUAL', billing_cycle: 'yearly', title: '年費版', note: '完整歷史、可導出、年繳' }
                ].map((plan) => (
                  <div key={plan.plan_code} className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
                    <div>
                      <div className="text-lg font-black text-slate-800">{plan.title}</div>
                      <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">{plan.note}</div>
                    </div>
                    <button
                      onClick={async () => {
                        if (!currentUser?.pin) return;
                        const resp = await activateSubscription(currentUser.pin, {
                          plan_code: plan.plan_code as 'FREE' | 'PRO' | 'ANNUAL',
                          billing_cycle: plan.billing_cycle as 'monthly' | 'yearly',
                          tax_addon_enabled: subscriptionInfo?.tax_addon_enabled ? 1 : 0
                        });
                        if (resp?.success) {
                          setSubscriptionInfo(resp.data);
                          setSubscriptionPolicy({
                            isPaid: plan.plan_code !== 'FREE',
                            historyDays: plan.plan_code === 'FREE' ? 30 : null,
                            canExport: plan.plan_code !== 'FREE',
                            canUseAdvancedSearch: plan.plan_code !== 'FREE',
                            canUseTaxReports: plan.plan_code !== 'FREE' && Boolean(resp.data.tax_addon_enabled),
                            maxAdminLogins: plan.plan_code === 'FREE' ? 1 : null,
                            canCreateStaffLogin: plan.plan_code !== 'FREE'
                          });
                        }
                      }}
                      className="w-full py-3 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest"
                    >
                      啟用 {plan.title}
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-6 p-6 bg-amber-50 border border-amber-100 rounded-3xl flex items-center justify-between">
                <div>
                  <div className="text-sm font-black text-amber-700">Tax Add-on</div>
                  <div className="text-[10px] font-bold text-amber-600 uppercase tracking-widest mt-1">專業稅務報表 / E-Invoice 預覽 / 後續對接 LHDN</div>
                </div>
                <button
                  onClick={async () => {
                    if (!currentUser?.pin) return;
                    const nextEnabled = subscriptionInfo?.tax_addon_enabled ? 0 : 1;
                    const resp = await activateSubscription(currentUser.pin, {
                      plan_code: (subscriptionInfo?.plan_code || 'FREE') as 'FREE' | 'PRO' | 'ANNUAL',
                      billing_cycle: (subscriptionInfo?.billing_cycle || 'monthly') as 'monthly' | 'yearly',
                      tax_addon_enabled: nextEnabled
                    });
                    if (resp?.success) {
                      setSubscriptionInfo(resp.data);
                      setSubscriptionPolicy((prev: any) => ({
                        ...(prev || {}),
                        maxAdminLogins: resp.data.plan_code === 'FREE' ? 1 : null,
                        canCreateStaffLogin: resp.data.plan_code !== 'FREE',
                        canUseTaxReports: (resp.data.plan_code !== 'FREE') && Boolean(resp.data.tax_addon_enabled)
                      }));
                    }
                  }}
                  className={cn("px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest", subscriptionInfo?.tax_addon_enabled ? "bg-emerald-600 text-white" : "bg-slate-900 text-white")}
                >
                  {subscriptionInfo?.tax_addon_enabled ? '已開通' : '開通 Add-on'}
                </button>
              </div>

              <div className="mt-6 p-6 bg-violet-50 border border-violet-100 rounded-3xl">
                <div className="flex items-start justify-between gap-6">
                  <div>
                    <div className="text-sm font-black text-violet-800">7 天付費功能免費體驗</div>
                    <div className="text-[10px] font-bold text-violet-600 uppercase tracking-widest mt-1">需先綁卡，每商戶僅可試用一次</div>
                  </div>
                  {subscriptionPolicy?.isTrial && (
                    <div className="px-4 py-2 rounded-2xl bg-violet-600 text-white text-[10px] font-black uppercase tracking-widest">
                      試用中
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4 mt-5">
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block mb-2">綁卡來源</label>
                    <select value={trialBillingSource} onChange={e => setTrialBillingSource(e.target.value as any)} className="w-full p-4 bg-white rounded-2xl border border-violet-100 outline-none font-black text-sm">
                      <option value="google_play">Google Play Billing</option>
                      <option value="card_gateway">信用卡網關</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block mb-2">綁卡參考碼</label>
                    <input value={trialCardRef} onChange={e => setTrialCardRef(e.target.value)} placeholder="例如 pm_xxx / gp_xxx" className="w-full p-4 bg-white rounded-2xl border border-violet-100 outline-none font-bold text-sm" />
                  </div>
                </div>
                <div className="flex justify-end mt-5">
                  <button
                    onClick={async () => {
                      if (!currentUser?.pin) return;
                      const resp = await startTrialSubscriptionApi(currentUser.pin, {
                        billing_source: trialBillingSource,
                        card_binding_ref: trialCardRef,
                        tax_addon_enabled: subscriptionInfo?.tax_addon_enabled ? 1 : 0
                      });
                      if (resp?.success) {
                        setSubscriptionInfo(resp.data);
                        setSubscriptionPolicy({
                          isPaid: true,
                          isTrial: true,
                          trialEndsAt: resp.data.trial_ends_at,
                          historyDays: null,
                          canExport: true,
                          canUseAdvancedSearch: true,
                          canUseTaxReports: Boolean(resp.data.tax_addon_enabled),
                          maxAdminLogins: null,
                          canCreateStaffLogin: true
                        });
                        setTrialCardRef('');
                      }
                    }}
                    className="px-6 py-3 bg-violet-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest"
                  >
                    啟用 7 天 Trial
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'tax' && (
          <div className="space-y-6">
            <div className="bg-white p-8 rounded-[3.5rem] border border-slate-100 shadow-sm">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-2xl font-black text-slate-800">馬來西亞稅務 / E-Invoice</h3>
                  <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] mt-2">LHDN / MYINVOIS READY STRUCTURE</p>
                </div>
                <div className="px-4 py-2 rounded-2xl bg-slate-100 text-slate-700 text-[10px] font-black uppercase tracking-widest">{subscriptionBadge.label}</div>
              </div>

              {!subscriptionPolicy?.canUseTaxReports ? (
                <div className="p-8 rounded-[2rem] bg-amber-50 border border-amber-100">
                  <div className="text-lg font-black text-amber-800 mb-2">此功能需開通 Tax Add-on</div>
                  <div className="text-sm text-amber-700">免費版或未開通稅務加購時，只能使用一般財務報表；專業稅務摘要與 E-Invoice 預覽需升級方案。</div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex gap-3">
                    <button
                      onClick={async () => {
                        if (!currentUser?.pin) return;
                        const now = Date.now();
                        const monthStart = new Date();
                        monthStart.setDate(1);
                        monthStart.setHours(0, 0, 0, 0);
                        const [summaryResp, previewResp] = await Promise.all([
                          fetchTaxSummary(currentUser.pin, { from: monthStart.getTime(), to: now, storeId: currentStore?.id }),
                          fetchEinvoicePreview(currentUser.pin, { from: monthStart.getTime(), to: now, storeId: currentStore?.id })
                        ]);
                        if (summaryResp?.success) setTaxSummary(summaryResp.data);
                        if (previewResp?.success) setEinvoicePreview(previewResp.data || []);
                      }}
                      className="px-6 py-3 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest"
                    >
                      載入本月稅務摘要
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="p-6 bg-slate-50 rounded-3xl">
                      <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Invoice Count</div>
                      <div className="text-3xl font-black text-slate-800">{taxSummary?.invoiceCount ?? '-'}</div>
                    </div>
                    <div className="p-6 bg-slate-50 rounded-3xl">
                      <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Taxable Sales</div>
                      <div className="text-3xl font-black text-slate-800">RM {Number(taxSummary?.taxableSales || 0).toFixed(2)}</div>
                    </div>
                    <div className="p-6 bg-slate-50 rounded-3xl">
                      <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Tax Amount</div>
                      <div className="text-3xl font-black text-slate-800">RM {Number(taxSummary?.taxAmount || 0).toFixed(2)}</div>
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-3xl p-6">
                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">E-Invoice Preview</div>
                    <div className="space-y-3 max-h-80 overflow-y-auto">
                      {einvoicePreview.length === 0 ? (
                        <div className="text-sm text-slate-400">尚未載入資料</div>
                      ) : (
                        einvoicePreview.slice(0, 20).map((row: any) => (
                          <div key={row.receipt_id} className="p-4 bg-white rounded-2xl border border-slate-100 flex items-center justify-between">
                            <div>
                              <div className="text-sm font-black text-slate-800">{row.receipt_id}</div>
                              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{row.seller_store_id} • {row.invoice_date}</div>
                            </div>
                            <div className="text-right">
                              <div className="text-sm font-black text-slate-800">RM {Number(row.total_including_tax || 0).toFixed(2)}</div>
                              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{row.currency}</div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      <AnimatePresence>
        {showTaxKeypad && (
          <VirtualKeypad 
            value={taxValue}
            onChange={setTaxValue}
            onConfirm={handleTaxConfirm}
            onCancel={() => setShowTaxKeypad(false)}
            title="設置銷售稅率 (%)"
          />
        )}
      </AnimatePresence>
    </div>
    </div>
  );
};

export const RoomGrid = ({ rooms, orderHistory, onSelectOrder, onSelectRoom }: any) => {
  const [view, setView] = useState('GRID');
  const pendingOrders = orderHistory.filter((o: any) => o.status === 'pending_room');

  return (
    <div className="flex flex-col h-full bg-slate-50 relative pb-32">
      {/* 顶部切换 */}
      <div className="shrink-0 p-5 flex gap-2">
        <button 
          onClick={() => setView('GRID')}
          className={cn(
            "flex-1 py-4 rounded-3xl font-black text-[10px] tracking-widest transition-all",
            view === 'GRID' ? "bg-slate-900 text-white shadow-xl shadow-slate-200" : "bg-white text-slate-400 border border-slate-100"
          )}
        >
          門面狀態 (GRID)
        </button>
        <button 
          onClick={() => setView('SPACE')}
          className={cn(
            "flex-1 py-4 rounded-3xl font-black text-[10px] tracking-widest transition-all",
            view === 'SPACE' ? "bg-slate-900 text-white shadow-xl shadow-slate-200" : "bg-white text-slate-400 border border-slate-100"
          )}
        >
          內部空間 (SPACE)
        </button>
      </div>

      {/* 網格區域 */}
      <div className="flex-1 overflow-y-auto px-5 relative pb-4 custom-scrollbar">
        {view === 'GRID' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
            {rooms.map((r: any) => {
              const progress = r.timer ? (1 - r.timer / 60) * 100 : 0;
              return (
                <button 
                  key={r.id} 
                  onClick={() => onSelectRoom?.(r)}
                  className={cn(
                    "p-4 sm:p-6 h-44 sm:h-52 rounded-[2.5rem] sm:rounded-[3.5rem] border transition-all relative overflow-hidden flex flex-col justify-between text-left active:scale-[0.98] shadow-sm",
                    r.status === 'VACANT' ? "bg-white border-slate-100" : 
                    r.status === 'OCCUPIED' ? "bg-slate-900 border-slate-800 text-white shadow-2xl" : "bg-amber-50 border-amber-100 shadow-amber-100/20"
                  )}
                >
                  <div className="relative z-10 w-full mb-2">
                    <span className={cn("text-[10px] font-black uppercase tracking-[0.2em] opacity-40", r.status === 'OCCUPIED' ? "text-slate-400" : "text-slate-500")}>{r.name}</span>
                  </div>
                  
                  {r.status === 'OCCUPIED' ? (
                    <div className="relative z-10 mt-2">
                       <div className="text-2xl sm:text-3xl font-black font-mono tracking-tighter tabular-nums mb-3">{r.timer || 0} <span className="text-[11px] opacity-40 font-sans tracking-normal">MIN</span></div>
                       <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                          <motion.div initial={{ width: 0 }} animate={{ width: `${progress}%` }} className="h-full bg-emerald-400" />
                       </div>
                    </div>
                  ) : (
                    <div className="relative z-10 flex flex-col gap-2">
                       <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-3xl bg-slate-50 flex items-center justify-center text-slate-200 border border-slate-100 shadow-inner">
                         <Bed size={24}/>
                       </div>
                       <div className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{r.status}</div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="absolute inset-0 p-8 h-[calc(100vh-350px)] overflow-hidden">
             <div className="w-full h-full border-4 border-dashed border-slate-200 rounded-[5rem] relative bg-slate-100/50">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center opacity-20 pointer-events-none">
                   <div className="text-[120px] font-black italic select-none">VENTUS SPA</div>
                   <p className="text-[10px] font-black uppercase tracking-[0.5em] mt-4">Interactive Floor Plan Manager</p>
                </div>
                
                {rooms.map((r: any, i: number) => (
                  <motion.div 
                    key={r.id}
                    drag
                    dragConstraints={{ left: 0, top: 0, right: 300, bottom: 400 }}
                    dragElastic={0.2}
                    className={cn(
                      "absolute p-5 rounded-[2.5rem] border shadow-2xl cursor-grab active:cursor-grabbing select-none flex flex-col justify-between transition-colors",
                      r.status === 'VACANT' ? "bg-white border-slate-100" : 
                      r.status === 'OCCUPIED' ? "bg-slate-900 border-slate-800 text-white" : "bg-amber-50 border-amber-100"
                    )}
                    style={{ 
                      width: 140, 
                      height: 140,
                      top: 40 + (i % 3) * 160,
                      left: 40 + Math.floor(i / 3) * 160
                    }}
                  >
                    <div className="text-[9px] font-black uppercase tracking-widest opacity-40">{r.name}</div>
                    {r.status === 'OCCUPIED' ? (
                       <div className="text-xl font-black font-mono tracking-tighter">{r.timer} <span className="text-[8px] opacity-40">M</span></div>
                    ) : (
                       <Bed size={20} className={cn(r.status === 'VACANT' ? "text-slate-100" : "text-amber-200")}/>
                    )}
                    <div className={cn("text-[8px] font-black uppercase tracking-widest text-center py-1 rounded-lg", r.status === 'VACANT' ? "bg-slate-50 text-slate-300" : "bg-white/10 text-white/40")}>{r.status}</div>
                  </motion.div>
                ))}
             </div>
          </div>
        )}

      </div>

      {/* 底部待處理盤 */}
      <div className="shrink-0 h-24 sm:h-28 bg-white border-t border-slate-100 flex items-center px-4 sm:px-5 gap-4 overflow-x-auto no-scrollbar shadow-[0_-10px_25px_-5px_rgba(0,0,0,0.05)] z-20 rounded-t-[2.5rem]">
        <div className="shrink-0 flex flex-col justify-center gap-1 min-w-[80px]">
          <div className="text-[8px] font-black text-slate-300 uppercase tracking-widest">Pending</div>
          <div className="text-2xl font-black font-mono text-violet-600 leading-none">{pendingOrders.length}</div>
        </div>
        
        <div className="flex gap-3 items-center">
          {pendingOrders.length === 0 ? (
            <div className="text-[9px] font-black italic text-slate-300 uppercase tracking-[0.2em]">All orders assigned</div>
          ) : (
            pendingOrders.map((o: any) => (
              <motion.button 
                key={o.id}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                onClick={() => onSelectOrder?.(o)}
                className="shrink-0 w-40 sm:w-44 h-16 sm:h-20 bg-slate-50 border border-slate-100 rounded-2xl flex flex-col justify-between p-3 active:scale-95 transition-all text-left group"
              >
                <div className="flex justify-between items-start">
                  <div className="text-[8px] font-bold text-violet-500 font-mono">{o.id.slice(-6)}</div>
                  <div className="flex gap-2">
                    <span className="text-[8px] font-black text-blue-500">M:{o.pax.m}</span>
                    <span className="text-[8px] font-black text-rose-500">F:{o.pax.f}</span>
                  </div>
                </div>
                <div className="text-[10px] font-black text-slate-700 truncate line-clamp-1">{o.items.map((i:any)=>i.name).join(', ')}</div>
                <div className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{o.customerName}</div>
              </motion.button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export const CashFlowView = ({ shifts, currentShift }: any) => {
  const [tab, setTab] = useState('current');
  const cashFlowSummary = {
    total: shifts.length,
    open: currentShift ? 1 : 0,
    latestBalance: Number(currentShift?.actualCash ?? currentShift?.cashSales ?? 0),
    latestDiff: Number(currentShift?.diff || 0)
  };

  return (
    <div className="p-5 h-full flex flex-col bg-slate-50 pb-32">
       <div className="flex gap-2 p-1.5 bg-slate-200/40 rounded-2xl mb-8 sticky top-0 z-10 backdrop-blur-xl">
          <button onClick={() => setTab('current')} className={cn("flex-1 py-3.5 rounded-xl font-black text-[10px] tracking-widest transition-all", tab === 'current' ? "bg-white shadow-sm text-slate-800" : "text-slate-400")}>CURRENT</button>
          <button onClick={() => setTab('history')} className={cn("flex-1 py-3.5 rounded-xl font-black text-[10px] tracking-widest transition-all", tab === 'history' ? "bg-white shadow-sm text-slate-800" : "text-slate-400")}>HISTORY</button>
       </div>

       <div className="flex-1 overflow-y-auto space-y-5">
         <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
           <div className="p-4 bg-white rounded-2xl border border-slate-100">
             <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">班次数</div>
             <div className="text-2xl font-black text-slate-900">{cashFlowSummary.total}</div>
           </div>
           <div className="p-4 bg-white rounded-2xl border border-slate-100">
             <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">開班中</div>
             <div className="text-2xl font-black text-emerald-600">{cashFlowSummary.open}</div>
           </div>
           <div className="p-4 bg-white rounded-2xl border border-slate-100">
             <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">最近結餘</div>
             <div className="text-2xl font-black text-violet-600">RM {cashFlowSummary.latestBalance.toFixed(2)}</div>
           </div>
           <div className="p-4 bg-white rounded-2xl border border-slate-100">
             <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">差異提示</div>
             <div className={cn("text-sm font-black", cashFlowSummary.latestDiff === 0 ? 'text-emerald-600' : 'text-rose-600')}>
               {cashFlowSummary.latestDiff === 0 ? '無差異' : `結班差異 ${cashFlowSummary.latestDiff > 0 ? '+' : ''}${cashFlowSummary.latestDiff.toFixed(2)}`}
             </div>
           </div>
         </div>

          {tab === 'current' ? (
            currentShift ? (
              <div className="bg-white rounded-[3rem] p-10 border border-slate-100 shadow-sm space-y-8">
                <div className="text-center">
                  <div className="w-20 h-20 bg-emerald-50 rounded-[2rem] flex items-center justify-center mx-auto mb-6 text-emerald-500 shadow-inner">
                     <TrendingUp size={40}/>
                  </div>
                  <div className="text-[10px] font-black opacity-30 uppercase tracking-[0.2em] mb-2">Current Shift Cash Sales</div>
                  <div className="text-5xl font-black font-mono tracking-tighter text-emerald-600 leading-none">RM {currentShift.cashSales?.toFixed(2)}</div>
                </div>
                <div className="pt-8 border-t space-y-4">
                  <div className="flex justify-between items-center text-[11px] font-bold">
                    <span className="opacity-30 uppercase tracking-widest">Opening Balance</span>
                    <span className="font-mono text-slate-600">RM {currentShift.initialCash?.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center text-[11px] font-bold">
                    <span className="opacity-30 uppercase tracking-widest">Gross Sales</span>
                    <span className="font-mono text-slate-600">RM {currentShift.totalSales?.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-80 flex flex-col items-center justify-center text-slate-300 gap-4 opacity-40">
                <Clock size={48}/>
                <p className="font-black text-[10px] uppercase tracking-[0.2em]">目前沒有班次現金流資料</p>
              </div>
            )
          ) : (
            shifts.length === 0 ? (
              <div className="h-80 flex flex-col items-center justify-center text-slate-300 gap-4 opacity-40">
                <History size={48}/>
                <p className="font-black text-[10px] uppercase tracking-[0.2em]">目前沒有班次現金流資料</p>
              </div>
            ) : (
              shifts.map((s: any) => (
                <div key={s.id} className="bg-white p-6 rounded-[2.5rem] border border-slate-100 flex items-center justify-between shadow-sm">
                   <div>
                     <div className="text-[8px] font-black opacity-30 uppercase tracking-widest mb-1.5">{new Date(s.endTime).toLocaleString()}</div>
                     <div className="text-sm font-black text-slate-700">Final Cash: <span className="font-mono ml-1">RM {s.actualCash?.toFixed(2)}</span></div>
                   </div>
                   <div className="text-right">
                     <div className="text-[8px] font-black opacity-30 uppercase mb-1 tracking-tighter">{s.diff === 0 ? '已對平' : '需對帳'}</div>
                     <div className={cn("text-sm font-black font-mono px-3 py-1 rounded-full", s.diff === 0 ? "bg-emerald-50 text-emerald-500" : "bg-rose-50 text-rose-500")}>
                        {s.diff > 0 ? '+' : ''}{(s.diff || 0).toFixed(2)}
                     </div>
                   </div>
                </div>
              ))
            )
          )}
       </div>
    </div>
  );
};

export const VIPView = ({ customers, setCustomers, onSelect }: any) => {
  const { withdrawCommission, orderHistory, currentUser } = usePos();
  const [search, setSearch] = useState('');
  const [showEdit, setShowEdit] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('INFO');

  const [showWithdrawModal, setShowWithdrawModal] = useState<any>(null);
  const [withdrawAmt, setWithdrawAmt] = useState('');
  const [managerPin, setManagerPin] = useState('');
  const [showPinInput, setShowPinInput] = useState(false);

  const filtered = customers.filter((c: any) => c.phone.includes(search) || c.name.includes(search));
  const vipSummary = {
    total: customers.length,
    vip: customers.filter((c: any) => c.type === 'VIP' || String(c.level || '').toLowerCase() === 'gold').length,
    recent: customers.filter((c: any) => c.created_at && new Date(c.created_at).getTime() >= Date.now() - 30 * 24 * 60 * 60 * 1000).length,
    wallet: customers.reduce((sum: number, c: any) => sum + Number(c.balance || 0), 0)
  };

  const handleSave = () => {
    if(!editingCustomer.name || !editingCustomer.phone) return;
    if (editingCustomer.id) {
      setCustomers((p: any) => p.map((c: any) => c.id === editingCustomer.id ? editingCustomer : c));
    } else {
      const newCust = {
        ...editingCustomer,
        id: Date.now().toString(),
        points: 0,
        balance: 0,
        pending_commission: 0,
        debts: []
      };
      setCustomers((p: any) => [newCust, ...p]);
    }
    if (currentUser?.pin) {
      void saveCustomer(currentUser.pin, {
        id: editingCustomer.id || String(Date.now()),
        name: editingCustomer.name,
        phone: editingCustomer.phone,
        email: editingCustomer.email,
        wallet_balance: editingCustomer.balance || 0,
        points_balance: editingCustomer.points || 0,
        referred_by: null,
        is_agent: editingCustomer.type === 'Agent' ? 1 : 0
      }).catch(() => {});
    }
    setShowEdit(false);
  };

  const handleWithdraw = () => {
    if(!showWithdrawModal || !withdrawAmt) return;
    const amount = parseFloat(withdrawAmt);
    const balance = showWithdrawModal.pending_commission || 0;
    
    if (amount > balance && !managerPin) {
      setShowPinInput(true);
      return;
    }
    
    withdrawCommission('AGENT', showWithdrawModal.id, amount, managerPin);
    setShowWithdrawModal(null);
    setWithdrawAmt('');
    setManagerPin('');
    setShowPinInput(false);
  };

  const VIP_TABS = [
    { id: 'INFO', name: '基本信息', icon: <User size={14}/> },
    { id: 'LOYALTY', name: '会员积分', icon: <Award size={14}/> },
    { id: 'WALLET', name: '钱包记账', icon: <Wallet size={14}/> },
    { id: 'HISTORY', name: '消费历史', icon: <History size={14}/> },
    { id: 'NOTES', name: '备注', icon: <FileText size={14}/> },
  ];

  const custHistory = orderHistory ? orderHistory.filter((o: any) => o.customerId === editingCustomer?.id) : [];

  return (
    <div className="p-4 sm:p-5 flex flex-col h-full bg-slate-50 pb-32">
      <div className="relative mb-5 sm:mb-8">
        <Search className="absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
        <input 
          type="text" 
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="搜尋會員電話、姓名 (SEARCH)" 
          className="w-full pl-12 sm:pl-14 pr-4 sm:pr-6 py-3.5 sm:py-5 rounded-2xl sm:rounded-[2rem] bg-white border-0 shadow-sm font-black text-[13px] outline-none focus:ring-4 ring-violet-50 transition-all placeholder:opacity-30" 
        />
      </div>

      <div className="flex-1 overflow-y-auto space-y-4">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">總顧客</div>
            <div className="text-2xl font-black text-slate-900">{vipSummary.total}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">VIP / Gold</div>
            <div className="text-2xl font-black text-amber-600">{vipSummary.vip}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">最近新增</div>
            <div className="text-2xl font-black text-violet-600">{vipSummary.recent}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">錢包總額</div>
            <div className="text-2xl font-black text-emerald-600">RM {vipSummary.wallet.toFixed(2)}</div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="h-80 flex flex-col items-center justify-center text-slate-300 gap-4 opacity-40">
             <div className="p-8 bg-white rounded-[3rem] shadow-sm"><Users size={48}/></div>
             <p className="font-black text-[10px] uppercase tracking-widest italic">No client records found</p>
          </div>
        ) : (
          filtered.map((c: any) => (
            <div 
              key={c.id} 
              className="w-full p-4 sm:p-6 bg-white rounded-2xl sm:rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col gap-3 sm:gap-4 text-left group"
            >
              <div className="flex items-center justify-between">
                <div onClick={() => { setEditingCustomer(c); setActiveTab('INFO'); setShowEdit(true); }} className="flex-1 flex items-center gap-5 cursor-pointer">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl sm:rounded-3xl bg-violet-50 flex items-center justify-center font-black text-violet-600 text-lg sm:text-xl border border-violet-100 shadow-sm">{c.name[0]}</div>
                  <div>
                    <div className="flex items-center gap-2">
                      <div className="font-black text-sm text-slate-800">{c.name}</div>
                      {c.type === 'Agent' && <span className="px-2 py-0.5 bg-amber-100 text-amber-600 rounded text-[7px] font-black uppercase">Agent</span>}
                    </div>
                    <div className="text-[10px] font-bold text-slate-400 tracking-wider font-mono opacity-80">{c.phone}</div>
                  </div>
                </div>
                <div className="text-right flex items-center gap-4 sm:gap-6">
                  <div>
                    <div className="text-[8px] font-black opacity-20 uppercase tracking-widest leading-none mb-1">Loyalty Points</div>
                    <div className="font-black font-mono text-emerald-500 text-lg leading-none">{c.points} <span className="text-[10px] opacity-40 uppercase font-sans">PT</span></div>
                  </div>
                  <button onClick={() => onSelect?.(c)} className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-violet-600 group-hover:text-white transition-all shadow-sm"><ChevronRight size={20}/></button>
                </div>
              </div>
              
              <div className="pt-4 border-t border-slate-50 flex items-center justify-between">
                <div>
                  <div className="text-[8px] font-black opacity-30 uppercase tracking-widest mb-1">Account Balance</div>
                  <div className="font-black font-mono text-slate-600">RM {(c.balance || 0).toFixed(2)}</div>
                </div>
                {c.type === 'Agent' && (
                  <div className="text-right">
                    <div className="text-[8px] font-black opacity-30 uppercase tracking-widest mb-1">Pending Commission</div>
                    <div className="font-black font-mono text-violet-600">RM {(c.pending_commission || 0).toFixed(2)}</div>
                  </div>
                )}
                <div className="flex gap-2">
                  <button onClick={() => { setEditingCustomer(c); setActiveTab('WALLET'); setShowEdit(true); }} className="px-3 sm:px-4 py-2 bg-slate-100 text-slate-600 rounded-xl text-[9px] font-black uppercase tracking-widest">钱包</button>
                  {c.type === 'Agent' && <button onClick={() => setShowWithdrawModal(c)} className="px-3 sm:px-4 py-2 bg-slate-900 text-white rounded-xl text-[9px] font-black uppercase tracking-widest">提現</button>}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <button onClick={() => { setEditingCustomer({ name: '', phone: '', type: 'Regular', level: 'Standard', gender: 'F' }); setActiveTab('INFO'); setShowEdit(true); }} className="h-14 sm:h-18 rounded-2xl sm:rounded-[2rem] bg-slate-900 text-white font-black text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-3 mt-6 sm:mt-8 shadow-2xl shadow-slate-200 active:scale-95 transition-all">
        <Plus size={20}/> 新增會員 (NEW VIP)
      </button>

      <AnimatePresence>
        {showEdit && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-0 sm:p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white w-full h-[100dvh] sm:h-[85vh] sm:max-w-4xl rounded-none sm:rounded-[3rem] flex flex-col sm:flex-row overflow-hidden shadow-2xl">
              {/* Sidebar Tabs */}
              <div className="sm:w-64 bg-slate-50 sm:border-r border-slate-100 p-4 sm:p-8 flex flex-col">
                <div className="mb-4 sm:mb-8 px-2 flex items-center justify-between">
                  <div>
                    <h2 className="text-lg sm:text-xl font-black tracking-tighter text-slate-800">会员档案</h2>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1 hidden sm:block">Client CRM</p>
                  </div>
                  <button onClick={() => setShowEdit(false)} className="sm:hidden p-2 rounded-xl bg-white border border-slate-100">
                    <X size={18} />
                  </button>
                </div>

                <div className="flex-1 sm:space-y-2 flex sm:flex-col gap-2 overflow-x-auto no-scrollbar">
                  {VIP_TABS.map(tab => (
                    <button 
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        "shrink-0 sm:w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all",
                        activeTab === tab.id ? "bg-slate-900 text-white shadow-lg" : "text-slate-400 hover:bg-slate-100"
                      )}
                    >
                      {tab.icon}
                      {tab.name}
                    </button>
                  ))}
                </div>

                <div className="pt-4 sm:pt-8 border-t border-slate-200">
                  <button onClick={handleSave} className="w-full py-4 sm:py-5 bg-violet-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-violet-200 active:scale-95 transition-all">保存资料 (SAVE)</button>
                  <button onClick={() => setShowEdit(false)} className="w-full mt-2 sm:mt-3 py-3 sm:py-4 text-slate-400 font-black text-[10px] uppercase tracking-widest">取消 (CANCEL)</button>
                </div>
              </div>

              {/* Main Content Areas */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-12 custom-scrollbar">
                 {activeTab === 'INFO' && (
                    <div className="space-y-8 max-w-2xl">
                       <div className="flex items-center gap-8 mb-10">
                          <div className="w-32 h-32 rounded-[2.5rem] bg-slate-100 flex items-center justify-center text-slate-300 border-2 border-dashed border-slate-200 relative group cursor-pointer overflow-hidden">
                            <Camera size={24}/>
                            <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[9px] font-black uppercase tracking-widest transition-all">Upload</div>
                          </div>
                           <div className="flex-1 space-y-4">
                            <h4 className="text-[10px] font-black uppercase tracking-widest opacity-30">姓名与电话 (Basic Profile)</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <input type="text" placeholder="姓名 NAME" value={editingCustomer.name} onChange={e => setEditingCustomer({...editingCustomer, name: e.target.value})} className="w-full p-5 bg-slate-50 rounded-2xl outline-none font-bold text-sm" />
                              <input type="tel" placeholder="电话 PHONE" value={editingCustomer.phone} onChange={e => setEditingCustomer({...editingCustomer, phone: e.target.value})} className="w-full p-5 bg-slate-50 rounded-2xl outline-none font-bold text-sm" />
                            </div>
                          </div>
                       </div>

                       <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8">
                          <div className="space-y-4">
                            <label className="text-[9px] font-black uppercase tracking-widest opacity-30 px-2">性别 GENDER</label>
                            <div className="flex gap-2 p-1.5 bg-slate-100 rounded-2xl">
                              <button onClick={() => setEditingCustomer({...editingCustomer, gender: 'F'})} className={cn("flex-1 py-3 rounded-xl font-black text-[9px] tracking-widest uppercase transition-all", editingCustomer.gender === 'F' ? "bg-white shadow-sm text-slate-800" : "text-slate-400")}>女性 F</button>
                              <button onClick={() => setEditingCustomer({...editingCustomer, gender: 'M'})} className={cn("flex-1 py-3 rounded-xl font-black text-[9px] tracking-widest uppercase transition-all", editingCustomer.gender === 'M' ? "bg-white shadow-sm text-slate-800" : "text-slate-400")}>男性 M</button>
                            </div>
                          </div>
                          <div className="space-y-4">
                            <label className="text-[9px] font-black uppercase tracking-widest opacity-30 px-2">出生日期 DOB</label>
                            <input type="date" value={editingCustomer.dob} onChange={e => setEditingCustomer({...editingCustomer, dob: e.target.value})} className="w-full p-5 bg-slate-50 rounded-2xl outline-none font-bold text-sm" />
                          </div>
                       </div>

                       <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8">
                          <div className="space-y-4">
                            <label className="text-[9px] font-black uppercase tracking-widest opacity-30 px-2">电子邮件 EMAIL</label>
                            <input type="email" value={editingCustomer.email} onChange={e => setEditingCustomer({...editingCustomer, email: e.target.value})} className="w-full p-5 bg-slate-50 rounded-2xl outline-none font-bold text-sm" />
                          </div>
                          <div className="space-y-4">
                            <label className="text-[9px] font-black uppercase tracking-widest opacity-30 px-2">国籍 NATIONALITY</label>
                            <select value={editingCustomer.nationality} onChange={e => setEditingCustomer({...editingCustomer, nationality: e.target.value})} className="w-full p-5 bg-slate-50 rounded-2xl outline-none font-black text-xs uppercase">
                               <option value="MY">马来西亚 (MALAYSIA)</option>
                               <option value="SG">新加坡 (SINGAPORE)</option>
                               <option value="CN">中国 (CHINA)</option>
                               <option value="OTHER">其他 (OTHER)</option>
                            </select>
                          </div>
                       </div>

                       <div className="space-y-4">
                          <label className="text-[9px] font-black uppercase tracking-widest opacity-30 px-2">详细住址 ADDRESS</label>
                          <textarea value={editingCustomer.address} onChange={e => setEditingCustomer({...editingCustomer, address: e.target.value})} rows={2} className="w-full p-5 bg-slate-50 rounded-2xl outline-none font-bold text-sm resize-none" />
                       </div>

                       <div className="space-y-4">
                          <label className="text-[9px] font-black uppercase tracking-widest opacity-30 px-2">喜好与敏感 PREFERENCES / ALLERGIES</label>
                          <textarea value={editingCustomer.preferences} onChange={e => setEditingCustomer({...editingCustomer, preferences: e.target.value})} placeholder="例如：力道要大，對某些按摩油敏感..." rows={3} className="w-full p-5 bg-rose-50/50 text-rose-700 rounded-2xl outline-none font-bold text-sm resize-none" />
                       </div>
                    </div>
                 )}

                 {activeTab === 'LOYALTY' && (
                    <div className="space-y-10 max-w-2xl">
                       <div className="grid grid-cols-2 gap-8">
                          <div className="space-y-4">
                            <label className="text-[9px] font-black uppercase tracking-widest opacity-30 px-2">会员等级 TIER</label>
                            <select value={editingCustomer.level} onChange={e => setEditingCustomer({...editingCustomer, level: e.target.value})} className="w-full p-5 bg-slate-50 rounded-2xl outline-none font-black text-xs uppercase tracking-widest">
                               <option value="Standard">Standard Tier</option>
                               <option value="Silver">Silver Tier (5% Off)</option>
                               <option value="Gold">Gold Tier (10% Off)</option>
                               <option value="Platinum">Platinum Tier (15% Off)</option>
                            </select>
                          </div>
                          <div className="space-y-4">
                            <label className="text-[9px] font-black uppercase tracking-widest opacity-30 px-2">可用积分 POINTS</label>
                            <div className="flex items-center gap-4">
                              <div className="flex-1 p-5 bg-white border border-slate-100 rounded-2xl font-black text-2xl font-mono text-emerald-500">{editingCustomer.points || 0}</div>
                              <button className="h-16 w-16 bg-slate-900 text-white rounded-2xl flex items-center justify-center active:scale-95 transition-all"><Settings size={20}/></button>
                            </div>
                          </div>
                       </div>

                       <div className="p-8 bg-slate-50 rounded-[2.5rem] space-y-6">
                          <h4 className="text-[10px] font-black uppercase tracking-widest opacity-30 px-2 leading-none">推荐人信息 REFERRER</h4>
                          <div className="space-y-4">
                            <div className="flex gap-2 p-1.5 bg-white rounded-2xl border border-slate-100">
                              <button onClick={() => setEditingCustomer({...editingCustomer, type: 'Regular'})} className={cn("flex-1 py-3 rounded-xl font-black text-[9px] tracking-widest uppercase transition-all", editingCustomer.type === 'Regular' ? "bg-slate-900 text-white shadow-sm" : "text-slate-400")}>普通会员</button>
                              <button onClick={() => setEditingCustomer({...editingCustomer, type: 'Agent'})} className={cn("flex-1 py-3 rounded-xl font-black text-[9px] tracking-widest uppercase transition-all", editingCustomer.type === 'Agent' ? "bg-amber-100 text-amber-600 shadow-sm" : "text-slate-400")}>AGENT/导游</button>
                            </div>
                            
                            {editingCustomer.type === 'Agent' ? (
                               <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
                                  <label className="text-[9px] font-black uppercase tracking-widest opacity-30 px-2">Agent 佣金比例 (%)</label>
                                  <input type="number" step="0.01" value={(editingCustomer.agent_commission_rate || 0) * 100} onChange={e => setEditingCustomer({...editingCustomer, agent_commission_rate: parseFloat(e.target.value)/100})} className="w-full p-5 bg-white border border-slate-100 rounded-2xl outline-none font-bold text-sm" />
                               </div>
                            ) : (
                               <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
                                  <label className="text-[9px] font-black uppercase tracking-widest opacity-30 px-2">关联推荐人 (ASSOCIATED AGENT)</label>
                                  <select value={editingCustomer.referredById || ''} onChange={e => setEditingCustomer({...editingCustomer, referredById: e.target.value})} className="w-full p-5 bg-white border border-slate-100 rounded-2xl outline-none font-black text-xs uppercase">
                                     <option value="">无推荐人 (NONE)</option>
                                     {customers.filter((c:any) => c.type === 'Agent').map((c:any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                                  </select>
                               </div>
                            )}
                          </div>
                       </div>
                    </div>
                 )}

                 {activeTab === 'WALLET' && (
                    <div className="space-y-10 max-w-2xl">
                       <div className="grid grid-cols-2 gap-8">
                          <div className="bg-emerald-50 border border-emerald-100 p-8 rounded-[2.5rem] flex flex-col justify-between h-48">
                             <div className="text-[10px] font-black uppercase tracking-widest text-emerald-600/50">Stored Balance</div>
                             <div className="text-4xl font-black font-mono text-emerald-600 leading-none">RM {(editingCustomer.balance || 0).toFixed(2)}</div>
                             <div className="flex gap-2">
                                <button className="flex-1 py-3 bg-emerald-600 text-white rounded-xl text-[9px] font-black uppercase tracking-widest shadow-lg shadow-emerald-200 active:scale-95">充值 (TOP-UP)</button>
                                <button className="py-3 px-4 bg-white text-emerald-600 rounded-xl text-[9px] font-black uppercase tracking-widest border border-emerald-200 active:scale-95">提现</button>
                             </div>
                          </div>
                          <div className="bg-rose-50 border border-rose-100 p-8 rounded-[2.5rem] flex flex-col justify-between h-48">
                             <div className="text-[10px] font-black uppercase tracking-widest text-rose-600/50">Total Unpaid Debts</div>
                             <div className="text-4xl font-black font-mono text-rose-600 leading-none">RM {customers.find((c:any)=>c.id===editingCustomer.id)?.debts?.reduce((s:number,d:any)=>s+ (d.amount-d.paid), 0).toFixed(2) || '0.00'}</div>
                             <button className="w-full py-3 bg-rose-600 text-white rounded-xl text-[9px] font-black uppercase tracking-widest shadow-lg shadow-rose-200 active:scale-95">收回欠款 (REPAY)</button>
                          </div>
                       </div>

                       <div className="space-y-6">
                          <h4 className="text-[10px] font-black uppercase tracking-widest opacity-30 px-2 leading-none">信用额度设置 CREDIT LIMIT</h4>
                          <div className="flex items-center gap-6">
                             <input type="number" placeholder="0.00" value={editingCustomer.creditLimit} onChange={e => setEditingCustomer({...editingCustomer, creditLimit: parseFloat(e.target.value)})} className="flex-1 p-6 bg-slate-50 rounded-2xl outline-none font-black text-2xl font-mono" />
                             <div className="flex-none p-6 bg-white border border-slate-100 rounded-2xl">
                                <label className="flex items-center gap-2 cursor-pointer">
                                   <div className={cn("w-12 h-6 rounded-full p-1 transition-all", editingCustomer.creditLimitEnabled ? "bg-violet-600":"bg-slate-300")} onClick={()=>setEditingCustomer({...editingCustomer, creditLimitEnabled: !editingCustomer.creditLimitEnabled})}>
                                      <div className={cn("w-4 h-4 bg-white rounded-full transition-all shadow-sm", editingCustomer.creditLimitEnabled ? "translate-x-6":"translate-x-0")}></div>
                                   </div>
                                   <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">启用授信</span>
                                </label>
                             </div>
                          </div>
                       </div>
                    </div>
                 )}

                 {activeTab === 'HISTORY' && (
                    <div className="space-y-4">
                       <h4 className="text-[10px] font-black uppercase tracking-widest opacity-30 px-2 leading-none mb-6">消费订单历史 (CONSUMPTION HISTORY)</h4>
                       {custHistory.length === 0 ? (
                          <div className="h-64 flex flex-col items-center justify-center text-slate-300 gap-4 opacity-40">
                             <History size={40}/>
                             <p className="font-black text-[9px] uppercase tracking-widest italic">No order history found</p>
                          </div>
                       ) : (
                          custHistory.map((o: any) => (
                            <div key={o.id} className="p-6 bg-white rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between">
                               <div>
                                  <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">{new Date(o.timestamp).toLocaleString()}</div>
                                  <div className="font-black text-sm text-slate-800">{o.items.map((i:any)=>i.name).join(' + ')}</div>
                               </div>
                               <div className="text-right">
                                  <div className="font-black font-mono text-sm">RM {o.grandTotal.toFixed(2)}</div>
                                  <div className="text-[7px] font-black text-emerald-500 uppercase tracking-widest mt-1">COMPLETED</div>
                               </div>
                            </div>
                          ))
                       )}
                    </div>
                 )}

                 {activeTab === 'NOTES' && (
                    <div className="space-y-4">
                       <label className="text-[9px] font-black uppercase tracking-widest opacity-30 px-2 leading-none mb-4 block">内部备注 INTERNAL NOTES</label>
                       <textarea value={editingCustomer.notes} onChange={e => setEditingCustomer({...editingCustomer, notes: e.target.value})} placeholder="只有員工可見的備註，例如顧客的特殊習慣、VIP待遇等..." rows={15} className="w-full p-8 bg-slate-50 rounded-[3rem] outline-none font-bold text-sm resize-none" />
                    </div>
                 )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showWithdrawModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-[3rem] p-10 w-full max-w-sm shadow-2xl">
              <div className="text-center mb-8">
                 <div className="w-20 h-20 bg-amber-50 text-amber-600 rounded-[2rem] flex items-center justify-center mx-auto mb-4 tracking-widest"><DollarSign size={40}/></div>
                 <h2 className="text-2xl font-black text-slate-800">AGENT 提現</h2>
                 <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2">{showWithdrawModal.name} • RM {(showWithdrawModal.pending_commission || 0).toFixed(2)}</p>
              </div>
              
              <div className="space-y-4 mb-10">
                 <div>
                    <label className="text-[9px] font-black opacity-30 tracking-widest uppercase mb-1 block px-2">Withdraw Amount</label>
                    <input type="number" placeholder="0.00" value={withdrawAmt} onChange={e => setWithdrawAmt(e.target.value)} className="w-full p-6 bg-slate-50 rounded-2xl outline-none font-black text-2xl font-mono text-center" />
                 </div>
                 
                 {showPinInput && (
                    <div className="p-5 bg-rose-50 rounded-2xl border border-rose-100 animate-in fade-in zoom-in-95">
                       <label className="text-[8px] font-black uppercase text-rose-500 block mb-2 tracking-widest text-center">Manager PIN Required (Excess Withdrawal)</label>
                       <input type="password" placeholder="ENTER PIN" value={managerPin} onChange={e => setManagerPin(e.target.value)} className="w-full p-4 bg-white rounded-xl outline-none font-black text-center tracking-widest" />
                    </div>
                 )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button onClick={() => { setShowWithdrawModal(null); setWithdrawAmt(''); setShowPinInput(false); setManagerPin(''); }} className="py-5 bg-slate-100 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500">取消</button>
                <button 
                  onClick={handleWithdraw} 
                  disabled={(parseFloat(withdrawAmt || '0') || 0) > (showWithdrawModal.wallet_balance ?? showWithdrawModal.pending_commission ?? 0)}
                  className={cn(
                    "py-5 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl active:scale-95 transition-all disabled:opacity-40 disabled:grayscale",
                    "bg-slate-900 text-white"
                  )}
                >
                  確認提現
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const POSView = () => {
  const { 
    items, cart, setCart, taxRate, pointsUse, 
    selectedCustomer, setSelectedCustomer,
    isShiftOpen, setIsShiftOpen,
    paxM, paxF, orderService, holdOrder, requireAuth,
    setOverlay, setPayState, setView
  } = usePos() as any;

  const [mobileTab, setMobileTab] = useState<'SERVICES' | 'CART'>('SERVICES');
  const [editingCartIndex, setEditingCartIndex] = useState<number | null>(null);

  const cartTotal = cart.reduce((s: any, i: any) => s + i.price * i.qty, 0);
  const totalWithTax = cartTotal * (1 + taxRate);
  
  const hc = validateHeadcount(cart);
  const isPosValid = cart.length > 0 && hc.ok;
  const editingCartItem = editingCartIndex === null ? null : cart[editingCartIndex] || null;
  const headcountDisplay = buildHeadcountDisplay(cart);

  const handleItemSelect = (item: any) => {
    if (!isShiftOpen) {
      setOverlay('SHIFT');
      return;
    }
    const existingIdx = cart.findIndex((i: any) => i.id === item.id);
    if (existingIdx >= 0) {
      const next = [...cart];
      next[existingIdx].qty += 1;
      setCart(next);
    } else {
      setCart((p: any) => [...p, { ...item, qty: 1, paxM: 0, paxF: 0 }]);
    }
  };

  const handleUpdateCartPax = (idx: number, gender: 'm' | 'f', val: number) => {
    const next = [...cart];
    if (gender === 'm') next[idx].paxM = val;
    else next[idx].paxF = val;
    setCart(next);
  };

  const handleUpdateCartQty = (idx: number, qty: number) => {
    const nextQty = Math.max(1, Number(qty || 1));
    const next = [...cart];
    next[idx] = { ...next[idx], qty: nextQty };
    setCart(next);
  };

  const handleUpdateCartNote = (idx: number, note: string) => {
    const next = [...cart];
    next[idx] = { ...next[idx], note };
    setCart(next);
  };

  const handleRemoveCartItem = (idx: number) => {
    setCart((prev: any[]) => prev.filter((_: any, i: number) => i !== idx));
    setEditingCartIndex((current) => {
      if (current === null) return null;
      if (current === idx) return null;
      return current > idx ? current - 1 : current;
    });
  };

  const cartCount = cart.reduce((s: any, i: any) => s + (i.qty || 0), 0);

  const ServicesGrid = (
    <div className="h-full overflow-y-auto px-4 pt-4 grid grid-cols-2 sm:grid-cols-3 gap-3 pb-28 custom-scrollbar">
      {items.map((i: any) => (
        <button
          key={i.id}
          onClick={() => handleItemSelect(i)}
          className="p-3 rounded-2xl flex flex-col justify-between items-start border bg-white shadow-sm active:scale-[0.98] text-left transition-all border-slate-100 hover:border-violet-200 group relative overflow-hidden min-h-[108px]"
        >
          <div className="flex justify-between items-start w-full relative z-10">
            <span className="text-[9px] font-black opacity-30 uppercase tracking-widest line-clamp-1">{i.cat}</span>
            {i.isHeadcount && (
              <div className="px-2 py-1 rounded-md bg-violet-600 text-white text-[7px] font-black shadow-lg shadow-violet-200">
                HEAD
              </div>
            )}
          </div>
          <div className="relative z-10">
            <span className="text-[11px] font-black leading-tight mt-1 group-hover:text-violet-600 transition-colors block line-clamp-2">
              {i.name}
            </span>
            <span className="text-lg font-black font-mono text-slate-900 mt-2 block">
              RM {(i.price || 0).toFixed(2)}
            </span>
          </div>
          <div className="absolute right-0 bottom-0 opacity-[0.03] grayscale text-5xl group-hover:scale-110 group-hover:rotate-12 transition-all p-2">
            {i.cat === '身體按摩' ? '💆' : i.cat === '足部護理' ? '🦶' : i.cat === '零售' ? '🛍️' : '✨'}
          </div>
        </button>
      ))}
    </div>
  );

  const CartPanel = (
    <div className="h-full flex flex-col gap-3 px-4 pt-4 pb-28 overflow-hidden">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col min-h-0">
        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/40">
          <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">購物車</h3>
          <span className="text-[10px] font-black text-violet-600 bg-violet-50 px-3 py-1 rounded-full uppercase">
            {cartCount} Items
          </span>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3 custom-scrollbar">
          <AnimatePresence>
            {cart.length === 0 ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-44 flex flex-col items-center justify-center text-slate-300 gap-3">
                <ShoppingCart size={40} className="opacity-20" />
                <span className="text-[10px] font-black uppercase tracking-widest">購物車目前為空</span>
              </motion.div>
            ) : (
              cart.map((item: any, idx: number) => (
                <motion.div
                  key={`${item.id}-${idx}`}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  onClick={() => setEditingCartIndex(idx)}
                  className="p-4 bg-slate-50/50 rounded-2xl border border-slate-100/60 cursor-pointer"
                >
                  <div className="flex justify-between items-start gap-3 mb-3">
                    <div className="flex items-start gap-3">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveCartItem(idx);
                        }}
                        className="w-9 h-9 bg-white text-rose-500 rounded-xl flex items-center justify-center shadow-sm border border-slate-100 active:scale-95"
                      >
                        ✕
                      </button>
                      <div>
                        <div className="text-[11px] font-black text-slate-800 leading-tight">{item.name}</div>
                        <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest mt-0.5">
                          {item.cat} × {item.qty}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[11px] font-black font-mono text-slate-900">RM {(item.price * item.qty).toFixed(2)}</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-200/50">
                    <div className="px-3 py-1.5 rounded-full bg-white border border-slate-100 text-[9px] font-black text-slate-700 uppercase tracking-widest">Qty {item.qty}</div>
                    <div className="px-3 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-[9px] font-black text-blue-700 uppercase tracking-widest">M {item.paxM || 0}</div>
                    <div className="px-3 py-1.5 rounded-full bg-rose-50 border border-rose-100 text-[9px] font-black text-rose-700 uppercase tracking-widest">F {item.paxF || 0}</div>
                    <div className="px-3 py-1.5 rounded-full bg-violet-50 border border-violet-100 text-[9px] font-black text-violet-700 uppercase tracking-widest">RM {(item.price * item.qty).toFixed(2)}</div>
                  </div>
                  {(item.isHeadcount || item.type === 'service') && (
                    <div className="grid grid-cols-2 gap-2 mt-3">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUpdateCartPax(idx, 'm', Math.max(0, (item.paxM || 0) - 1));
                        }}
                        className="h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-between px-4"
                      >
                        <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest">男 M</span>
                        <span className="text-lg font-black text-blue-700">{item.paxM || 0}</span>
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUpdateCartPax(idx, 'f', Math.max(0, (item.paxF || 0) - 1));
                        }}
                        className="h-12 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-between px-4"
                      >
                        <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest">女 F</span>
                        <span className="text-lg font-black text-rose-700">{item.paxF || 0}</span>
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUpdateCartPax(idx, 'm', (item.paxM || 0) + 1);
                        }}
                        className="h-11 rounded-2xl bg-white border border-blue-100 text-blue-700 font-black text-[11px] uppercase tracking-widest"
                      >
                        男 +1
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUpdateCartPax(idx, 'f', (item.paxF || 0) + 1);
                        }}
                        className="h-11 rounded-2xl bg-white border border-rose-100 text-rose-700 font-black text-[11px] uppercase tracking-widest"
                      >
                        女 +1
                      </button>
                    </div>
                  )}
                  {item.note && (
                    <div className="text-[9px] font-bold text-slate-500 mt-2 line-clamp-2">{item.note}</div>
                  )}
                  <div className="text-[9px] font-bold text-slate-400 mt-3">點擊可調整數量 / 人頭 / 備註</div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3 shrink-0">
        <button
          onClick={() => setView('CUSTOMER')}
          className="w-full flex items-center justify-between bg-slate-50 p-3 rounded-2xl border border-slate-100"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-violet-600 text-white flex items-center justify-center shadow-lg shadow-violet-200">
              <Users size={18} />
            </div>
            <div className="text-left">
              <div className="text-[9px] font-black opacity-40 uppercase tracking-widest">會員</div>
              <div className="text-[11px] font-black text-slate-800">{selectedCustomer ? selectedCustomer.name : '散客 (WALK-IN)'}</div>
            </div>
          </div>
          <ChevronRight size={18} className="text-slate-300" />
        </button>

        <div className="space-y-2">
          <div className="flex justify-between text-[10px] font-black">
            <span className="opacity-40 uppercase tracking-widest">Subtotal</span>
            <span className="font-mono">RM {cartTotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-[10px] font-black">
            <span className="opacity-40 uppercase tracking-widest">SST</span>
            <span className="font-mono">RM {(cartTotal * taxRate).toFixed(2)}</span>
          </div>
          <div className="flex justify-between items-end pt-3 border-t border-slate-100">
            <span className="text-[10px] font-black uppercase tracking-widest">Total</span>
            <span className="text-2xl font-black font-mono tracking-tighter text-slate-900">
              RM {((totalWithTax - pointsUse / 100) || 0).toFixed(2)}
            </span>
          </div>
        </div>

        <div
          className={cn(
            "p-3 rounded-2xl text-[10px] font-black uppercase tracking-widest text-center",
            hc.ok ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : "bg-rose-50 text-rose-500 border border-rose-100"
          )}
        >
          {hc.ok ? '✅ 客數匹配' : `⚠️ 還需調整人頭：目前 ${hc.actual} / 應有 ${hc.required}`}
        </div>
        {!hc.ok && (
          <div className="text-[9px] font-bold text-rose-500 text-center">請在購物車項目內補足男女人數</div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => {
              orderService();
              setView('ROOM');
            }}
            disabled={!isPosValid}
            className={cn(
              "h-14 rounded-2xl font-black text-[11px] uppercase tracking-widest transition-all active:scale-95 disabled:opacity-40 disabled:grayscale",
              isPosValid ? "bg-slate-900 text-white" : "bg-slate-200 text-slate-400"
            )}
          >
            下單
          </button>
          <button
            onClick={() => {
              setPayState({ total: totalWithTax - pointsUse / 100, paid: 0, balance: totalWithTax - pointsUse / 100, lines: [] });
              setOverlay('PAYMENT');
            }}
            disabled={!isPosValid}
            className={cn(
              "h-14 rounded-2xl font-black text-[11px] uppercase tracking-widest transition-all active:scale-95 disabled:opacity-40 disabled:grayscale",
              isPosValid ? "bg-violet-600 text-white" : "bg-slate-200 text-slate-400"
            )}
          >
            結賬
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-full overflow-hidden bg-slate-50">
      {/* Top toolbar */}
      <div className="bg-white px-4 py-3 border-b border-slate-100 z-20">
        <div className="flex items-center justify-between gap-3">
          <div className="flex gap-2">
            <button
              onClick={holdOrder}
              disabled={cart.length === 0}
              className="px-3 py-2 bg-amber-50 text-amber-600 rounded-xl font-black text-[10px] uppercase tracking-widest active:scale-95 transition-all disabled:opacity-30"
            >
              掛單
            </button>
            <button
              onClick={() => setCart([])}
              disabled={cart.length === 0}
              className="px-3 py-2 bg-slate-50 text-slate-500 rounded-xl font-black text-[10px] uppercase tracking-widest active:scale-95 transition-all disabled:opacity-30"
            >
              清空
            </button>
          </div>
          <div className="hidden sm:flex bg-slate-100 p-1 rounded-xl">
            {['全部', '按摩', '美容', '零售'].map((c) => (
              <button key={c} className="px-3 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest opacity-50 hover:opacity-100 active:bg-white active:shadow-sm">
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 lg:grid-cols-4 gap-2">
          <div className="bg-blue-50 border border-blue-100 rounded-2xl px-3 py-3">
            <div className="text-[9px] font-black text-blue-500 uppercase tracking-widest">男 M</div>
            <div className="text-2xl font-black text-blue-700 mt-1">{headcountDisplay.totalMale}</div>
          </div>
          <div className="bg-rose-50 border border-rose-100 rounded-2xl px-3 py-3">
            <div className="text-[9px] font-black text-rose-500 uppercase tracking-widest">女 F</div>
            <div className="text-2xl font-black text-rose-700 mt-1">{headcountDisplay.totalFemale}</div>
          </div>
          <div className="bg-slate-50 border border-slate-100 rounded-2xl px-3 py-3">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">目前人頭</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{headcountDisplay.totalGuests}</div>
          </div>
          <div className={cn(
            "rounded-2xl px-3 py-3 border",
            headcountDisplay.status === 'matched' ? 'bg-emerald-50 border-emerald-100' : 'bg-amber-50 border-amber-100'
          )}>
            <div className={cn("text-[9px] font-black uppercase tracking-widest", headcountDisplay.status === 'matched' ? 'text-emerald-500' : 'text-amber-500')}>
              應有人頭
            </div>
            <div className={cn("text-xl font-black mt-1", headcountDisplay.status === 'matched' ? 'text-emerald-700' : 'text-amber-700')}>
              {headcountDisplay.expectedGuests}
            </div>
          </div>
        </div>

        {/* Mobile segmented tabs */}
        <div className="mt-3 lg:hidden">
          <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-2xl">
            <button
              onClick={() => setMobileTab('SERVICES')}
              className={cn(
                "py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                mobileTab === 'SERVICES' ? "bg-white shadow-sm text-slate-900" : "text-slate-500"
              )}
            >
              服務
            </button>
            <button
              onClick={() => setMobileTab('CART')}
              className={cn(
                "py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all relative",
                mobileTab === 'CART' ? "bg-white shadow-sm text-slate-900" : "text-slate-500"
              )}
            >
              購物車
              {cartCount > 0 && (
                <span className="ml-2 inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-violet-600 text-white text-[9px] font-black">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile: show one panel at a time */}
      <div className="flex-1 overflow-hidden lg:hidden">
        <div className="h-full">
          {mobileTab === 'SERVICES' ? ServicesGrid : CartPanel}
        </div>

        {mobileTab === 'SERVICES' && cartCount > 0 && (
          <div className="fixed left-0 right-0 bottom-28 px-4 z-20 lg:hidden">
            <button
              onClick={() => setMobileTab('CART')}
              className="w-full bg-slate-900 text-white rounded-2xl px-4 py-3 shadow-2xl shadow-slate-300 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <ShoppingCart size={18} />
                <span className="text-[11px] font-black uppercase tracking-widest">查看購物車</span>
              </div>
              <span className="text-[11px] font-black font-mono">RM {((totalWithTax - pointsUse / 100) || 0).toFixed(2)}</span>
            </button>
          </div>
        )}
      </div>

      {/* Desktop: keep original two-panel layout (services + cart + summary) */}
      <div className="hidden lg:block">
        {ServicesGrid}
        <div className="flex flex-col lg:flex-row gap-4 p-5 lg:h-[400px]">
          {/* Cart Listing */}
          <div className="flex-1 bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50 flex flex-col overflow-hidden">
            <div className="p-6 border-b border-slate-50 flex justify-between items-center bg-slate-50/30">
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">已選清單 (SHOPPING CART)</h3>
              <span className="text-[10px] font-black text-violet-600 bg-violet-50 px-3 py-1 rounded-full uppercase">
                {cartCount} Items
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
              <AnimatePresence>
                {cart.length === 0 ? (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full flex flex-col items-center justify-center text-slate-300 gap-4">
                    <ShoppingCart size={48} className="opacity-20" />
                    <span className="text-[10px] font-black uppercase tracking-widest">購物車目前為空</span>
                  </motion.div>
                ) : (
                  cart.map((item: any, idx: number) => (
                    <motion.div
                      key={`${item.id}-${idx}`}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      onClick={() => setEditingCartIndex(idx)}
                      className="p-5 bg-slate-50/50 rounded-3xl border border-slate-100/50 group cursor-pointer"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-4">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveCartItem(idx);
                            }}
                            className="w-10 h-10 bg-white text-rose-500 rounded-xl flex items-center justify-center shadow-sm border border-slate-100 hover:bg-rose-500 hover:text-white transition-all transform group-hover:scale-105 active:scale-95"
                          >
                            ✕
                          </button>
                          <div>
                            <div className="text-[11px] font-black text-slate-800">{item.name}</div>
                            <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest mt-0.5">
                              {item.cat} x {item.qty}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-black font-mono text-slate-900">RM {(item.price * item.qty).toFixed(2)}</div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-slate-200/50">
                        <div className="px-3 py-2 rounded-full bg-white border border-slate-100 text-[9px] font-black text-slate-700 uppercase tracking-widest">Qty {item.qty}</div>
                        <div className="px-3 py-2 rounded-full bg-blue-50 border border-blue-100 text-[9px] font-black text-blue-700 uppercase tracking-widest">M {item.paxM || 0}</div>
                        <div className="px-3 py-2 rounded-full bg-rose-50 border border-rose-100 text-[9px] font-black text-rose-700 uppercase tracking-widest">F {item.paxF || 0}</div>
                        <div className="px-3 py-2 rounded-full bg-violet-50 border border-violet-100 text-[9px] font-black text-violet-700 uppercase tracking-widest">RM {(item.price * item.qty).toFixed(2)}</div>
                      </div>
                      {(item.isHeadcount || item.type === 'service') && (
                        <div className="grid grid-cols-4 gap-2 mt-3">
                          <button onClick={(e) => { e.stopPropagation(); handleUpdateCartPax(idx, 'm', Math.max(0, (item.paxM || 0) - 1)); }} className="h-11 rounded-2xl bg-blue-50 border border-blue-100 text-blue-700 font-black">M-</button>
                          <button onClick={(e) => { e.stopPropagation(); handleUpdateCartPax(idx, 'm', (item.paxM || 0) + 1); }} className="h-11 rounded-2xl bg-white border border-blue-100 text-blue-700 font-black">M+</button>
                          <button onClick={(e) => { e.stopPropagation(); handleUpdateCartPax(idx, 'f', Math.max(0, (item.paxF || 0) - 1)); }} className="h-11 rounded-2xl bg-rose-50 border border-rose-100 text-rose-700 font-black">F-</button>
                          <button onClick={(e) => { e.stopPropagation(); handleUpdateCartPax(idx, 'f', (item.paxF || 0) + 1); }} className="h-11 rounded-2xl bg-white border border-rose-100 text-rose-700 font-black">F+</button>
                        </div>
                      )}
                      {item.note && (
                        <div className="text-[10px] font-bold text-slate-500 mt-3 line-clamp-2">{item.note}</div>
                      )}
                      <div className="text-[10px] font-bold text-slate-400 mt-3">點擊卡片可調整數量 / 人頭 / 備註</div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Footer Controls */}
          <div className="lg:w-[400px] shrink-0 bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50 p-6 flex flex-col justify-between overflow-hidden">
            <div className="space-y-6">
              <div className="flex items-center justify-between bg-slate-50 p-4 rounded-[2rem] border border-slate-100 hover:bg-slate-100 transition-colors cursor-pointer group" onClick={() => setView('CUSTOMER')}>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-violet-600 text-white flex items-center justify-center shadow-lg shadow-violet-200 transform group-hover:scale-110 transition-transform">
                    <Users size={20} />
                  </div>
                  <div>
                    <div className="text-[9px] font-black opacity-30 uppercase tracking-[0.2em] mb-0.5">選擇會員 (CUSTOMER)</div>
                    <div className="text-xs font-black text-slate-800">{selectedCustomer ? selectedCustomer.name : "散客 (WALK-IN)"}</div>
                  </div>
                </div>
                <div className="text-slate-300 group-hover:text-violet-500 transition-colors">
                  <ChevronRight size={20} />
                </div>
              </div>

              <div className="rounded-[2rem] bg-gradient-to-br from-slate-900 via-violet-700 to-violet-500 p-5 text-white shadow-2xl shadow-violet-200">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-[9px] font-black uppercase tracking-[0.3em] opacity-60">收銀台</div>
                    <div className="text-2xl font-black mt-2">應付總額</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[9px] font-black uppercase tracking-widest opacity-60">Total Due</div>
                    <div className="text-4xl font-black font-mono tracking-tighter mt-2">
                      RM {((totalWithTax - pointsUse / 100) || 0).toFixed(2)}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 mt-5">
                  <div className="rounded-2xl bg-white/10 px-4 py-3">
                    <div className="text-[8px] font-black uppercase tracking-widest opacity-70">小計</div>
                    <div className="text-lg font-black font-mono mt-2">RM {cartTotal.toFixed(2)}</div>
                  </div>
                  <div className="rounded-2xl bg-white/10 px-4 py-3">
                    <div className="text-[8px] font-black uppercase tracking-widest opacity-70">SST</div>
                    <div className="text-lg font-black font-mono mt-2">RM {(cartTotal * taxRate).toFixed(2)}</div>
                  </div>
                  <div className="rounded-2xl bg-white/10 px-4 py-3">
                    <div className="text-[8px] font-black uppercase tracking-widest opacity-70">購物車</div>
                    <div className="text-lg font-black mt-2">{cartCount} 項</div>
                  </div>
                </div>
              </div>

              <div className="space-y-3 px-2">
                {pointsUse > 0 && (
                  <div className="flex justify-between items-center text-emerald-500">
                    <span className="text-[10px] font-black uppercase tracking-widest">積分抵扣 Points</span>
                    <span className="text-sm font-black font-mono">- RM {(pointsUse / 100).toFixed(2)}</span>
                  </div>
                )}
                <div className="rounded-2xl bg-slate-50 border border-slate-100 px-4 py-4">
                  <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">收銀提示</div>
                  <div className="text-[11px] font-bold text-slate-600">
                    先確認男女人頭、會員、服務項目與應付金額，再進入付款。
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-6">
              <div
                className={cn(
                  "p-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-center transition-all",
                  hc.ok ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : "bg-rose-50 text-rose-500 border border-rose-100"
                )}
              >
                {headcountDisplay.badgeText}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="p-3 rounded-2xl bg-blue-50 border border-blue-100 text-center">
                  <div className="text-[8px] font-black text-blue-500 uppercase tracking-widest">男</div>
                  <div className="text-xl font-black text-blue-700 mt-1">{headcountDisplay.totalMale}</div>
                </div>
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-100 text-center">
                  <div className="text-[8px] font-black text-rose-500 uppercase tracking-widest">女</div>
                  <div className="text-xl font-black text-rose-700 mt-1">{headcountDisplay.totalFemale}</div>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-center">
                  <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest">應有</div>
                  <div className="text-xl font-black text-slate-900 mt-1">{headcountDisplay.expectedGuests}</div>
                </div>
              </div>
              {!hc.ok && (
                <div className="text-[10px] font-bold text-rose-500 text-center">請在購物車項目內補足男女人數</div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => {
                    orderService();
                    setView('ROOM');
                  }}
                  disabled={!isPosValid}
                  className={cn(
                    "h-24 rounded-3xl font-black text-[12px] uppercase tracking-widest transition-all shadow-xl active:scale-95 disabled:grayscale disabled:opacity-40",
                    isPosValid ? "bg-slate-900 text-white shadow-slate-200" : "bg-slate-200 text-slate-400"
                  )}
                >
                  前往分房
                </button>
                <button
                  onClick={() => {
                    setPayState({ total: totalWithTax - pointsUse / 100, paid: 0, balance: totalWithTax - pointsUse / 100, lines: [] });
                    setOverlay('PAYMENT');
                  }}
                  disabled={!isPosValid}
                  className={cn(
                    "h-24 rounded-3xl font-black text-[12px] uppercase tracking-widest transition-all shadow-xl active:scale-95 disabled:grayscale disabled:opacity-40",
                    isPosValid ? "bg-violet-600 text-white shadow-violet-200" : "bg-slate-200 text-slate-400"
                  )}
                >
                  立即付款
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {editingCartItem && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingCartIndex(null)}
              className="fixed inset-0 bg-slate-900/30 z-40"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 260, damping: 28 }}
              className="fixed left-0 right-0 bottom-0 z-50 px-4 pb-4"
            >
              <div className="max-w-2xl mx-auto bg-white rounded-t-[2rem] rounded-b-[2rem] shadow-2xl border border-slate-100 p-5 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">{editingCartItem.cat}</div>
                    <div className="text-lg font-black text-slate-900">{editingCartItem.name}</div>
                    <div className="text-[10px] font-bold text-slate-500 mt-2">
                      小計 RM {(editingCartItem.price * editingCartItem.qty).toFixed(2)}
                    </div>
                  </div>
                  <button
                    onClick={() => setEditingCartIndex(null)}
                    className="px-3 py-2 rounded-2xl bg-slate-100 text-slate-600 text-[10px] font-black uppercase tracking-widest"
                  >
                    關閉
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">數量 Qty</div>
                    <div className="flex items-center justify-between gap-3">
                      <button
                        onClick={() => handleUpdateCartQty(editingCartIndex!, Math.max(1, (editingCartItem.qty || 1) - 1))}
                        className="w-12 h-12 rounded-2xl bg-white border border-slate-100 text-lg font-black"
                      >
                        -
                      </button>
                      <div className="text-2xl font-black font-mono text-slate-900">{editingCartItem.qty || 1}</div>
                      <button
                        onClick={() => handleUpdateCartQty(editingCartIndex!, (editingCartItem.qty || 1) + 1)}
                        className="w-12 h-12 rounded-2xl bg-white border border-slate-100 text-lg font-black"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="p-4 bg-violet-50 rounded-2xl border border-violet-100">
                    <div className="text-[9px] font-black text-violet-500 uppercase tracking-widest mb-2">規則提示</div>
                    <div className="text-sm font-black text-violet-700">
                      {(editingCartItem.isHeadcount || editingCartItem.type === 'service')
                        ? `此項需配人頭，Qty ${editingCartItem.qty} 對應 M+F 應為 ${editingCartItem.qty}`
                        : '此項不強制人頭'}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100">
                    <div className="text-[9px] font-black text-blue-500 uppercase tracking-widest mb-2">男人數 M</div>
                    <div className="flex items-center justify-between gap-3">
                      <button
                        onClick={() => handleUpdateCartPax(editingCartIndex!, 'm', Math.max(0, (editingCartItem.paxM || 0) - 1))}
                        className="w-12 h-12 rounded-2xl bg-white border border-blue-100 text-lg font-black text-blue-700"
                      >
                        -
                      </button>
                      <div className="text-2xl font-black font-mono text-blue-700">{editingCartItem.paxM || 0}</div>
                      <button
                        onClick={() => handleUpdateCartPax(editingCartIndex!, 'm', (editingCartItem.paxM || 0) + 1)}
                        className="w-12 h-12 rounded-2xl bg-white border border-blue-100 text-lg font-black text-blue-700"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="p-4 bg-rose-50 rounded-2xl border border-rose-100">
                    <div className="text-[9px] font-black text-rose-500 uppercase tracking-widest mb-2">女人數 F</div>
                    <div className="flex items-center justify-between gap-3">
                      <button
                        onClick={() => handleUpdateCartPax(editingCartIndex!, 'f', Math.max(0, (editingCartItem.paxF || 0) - 1))}
                        className="w-12 h-12 rounded-2xl bg-white border border-rose-100 text-lg font-black text-rose-700"
                      >
                        -
                      </button>
                      <div className="text-2xl font-black font-mono text-rose-700">{editingCartItem.paxF || 0}</div>
                      <button
                        onClick={() => handleUpdateCartPax(editingCartIndex!, 'f', (editingCartItem.paxF || 0) + 1)}
                        className="w-12 h-12 rounded-2xl bg-white border border-rose-100 text-lg font-black text-rose-700"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">備註 Note</div>
                  <textarea
                    value={editingCartItem.note || ''}
                    onChange={(e) => handleUpdateCartNote(editingCartIndex!, e.target.value)}
                    placeholder="備註（選填）"
                    className="w-full min-h-[88px] rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none text-sm font-medium resize-none"
                  />
                </div>

                {(editingCartItem.isHeadcount || editingCartItem.type === 'service') && (
                  <div
                    className={cn(
                      'p-3 rounded-2xl text-[10px] font-black uppercase tracking-widest text-center',
                      Number(editingCartItem.paxM || 0) + Number(editingCartItem.paxF || 0) === Number(editingCartItem.qty || 0)
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                        : 'bg-amber-50 text-amber-700 border border-amber-100'
                    )}
                  >
                    {Number(editingCartItem.paxM || 0) + Number(editingCartItem.paxF || 0) === Number(editingCartItem.qty || 0)
                      ? '此項人頭已匹配'
                      : `此項尚未匹配：目前 ${Number(editingCartItem.paxM || 0) + Number(editingCartItem.paxF || 0)} / 應有 ${editingCartItem.qty || 0}`}
                  </div>
                )}

                <button
                  onClick={() => handleRemoveCartItem(editingCartIndex!)}
                  className="w-full h-12 rounded-2xl bg-rose-50 text-rose-600 font-black text-[11px] uppercase tracking-widest border border-rose-100"
                >
                  刪除此項
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export const StaffView = ({ staff, setStaff }: any) => {
  const { addTherapist, addAuditLog, vouchers, subscriptionPolicy, currentUser, currentStore, stores, orderHistory, rooms } = usePos() as any;
  const [showEdit, setShowEdit] = useState(false);
  const [editingStaff, setEditingStaff] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('active');
  const canCreateStaffLogin = subscriptionPolicy?.canCreateStaffLogin !== false;
  const storeScopedStaff = filterStaffByStore(staff, currentStore);
  const allowCrossStoreAssign = canSwitchStore(currentUser?.role);

  const handleSave = async () => {
    if (!editingStaff.name) return;
    const sanitizedStaff = canCreateStaffLogin ? editingStaff : { ...editingStaff, pin: '' };
    if (!canCreateStaffLogin && editingStaff?.pin) {
      alert('免費版僅支援 1 個 Admin 登入。員工資料可記錄，但建立員工 PIN 需升級訂閱。');
    }
    let savedRow: any = null;
    if (currentUser?.pin) {
      try {
        const resp = await saveMerchantEmployeeApi(currentUser.pin, {
          id: editingStaff.id,
          storeId: resolveStaffStoreAssignment(allowCrossStoreAssign, currentStore?.id, editingStaff.store_id),
          name: sanitizedStaff.name,
          role: sanitizedStaff.position === 'SUPERVISOR' ? 'Manager' : (sanitizedStaff.role || 'Therapist'),
          pin: sanitizedStaff.pin || null,
          canLogin: Boolean(sanitizedStaff.pin)
        });
        if (resp?.success) savedRow = resp.data;
      } catch {
        // keep local fallback
      }
    }
    const mergedStaff = savedRow ? {
      ...sanitizedStaff,
      id: savedRow.id,
      role: savedRow.role,
      store_id: savedRow.store_id || resolveStaffStoreAssignment(allowCrossStoreAssign, currentStore?.id, sanitizedStaff.store_id),
      pin: savedRow.pin || '',
      status: savedRow.status === 'inactive' ? 'inactive' : sanitizedStaff.status
    } : sanitizedStaff;
    if (editingStaff.id) {
      setStaff((prev: any) => prev.map((s: any) => s.id === editingStaff.id ? mergedStaff : s));
      addAuditLog('UPDATE_STAFF', 'staff', editingStaff.id, { name: editingStaff.name, login_enabled: Boolean(mergedStaff.pin) });
    } else {
      if (savedRow) {
        setStaff((prev: any) => [
          ...prev,
          {
            ...mergedStaff,
            wallet_balance: mergedStaff.wallet_balance || mergedStaff.balance || 0,
            count: mergedStaff.count || 0
          }
        ]);
        addAuditLog('CREATE_STAFF', 'STAFF', mergedStaff.id, { name: mergedStaff.name, login_enabled: Boolean(mergedStaff.pin) });
      } else {
        addTherapist(mergedStaff);
      }
    }
    setShowEdit(false);
  };

  const filtered = storeScopedStaff.filter((s: any) => activeTab === 'active' ? (s.status !== 'inactive' && s.status !== 'OFF') : (s.status === 'inactive' || s.status === 'OFF'));
  const dutyStatusOptions = [
    { value: 'ON_DUTY', label: 'ON DUTY' },
    { value: 'BREAK', label: 'BREAK' },
    { value: 'OFF_DUTY', label: 'OFF DUTY' }
  ] as const;
  const staffSummary = {
    total: filtered.length,
    onDuty: filtered.filter((row: any) => getDefaultDutyStatus(row.dutyStatus) === 'ON_DUTY').length,
    busy: filtered.filter((row: any) => row.status === 'busy' || row.status === 'BUSY').length,
    available: filtered.filter((row: any) => row.status === 'available' || row.status === 'ONLINE').length
  };

  const handleDutyStatusChange = (member: any, nextDutyStatus: string) => {
    const previousDutyStatus = getDefaultDutyStatus(member.dutyStatus);
    if (previousDutyStatus === nextDutyStatus) return;

    setStaff((prev: any[]) =>
      prev.map((row: any) => (
        row.id === member.id
          ? { ...row, dutyStatus: nextDutyStatus }
          : row
      ))
    );

    addAuditLog?.('STAFF_DUTY_STATUS', 'STAFF', member.id, {
      previousDutyStatus,
      dutyStatus: nextDutyStatus,
      store_id: member.store_id
    });
  };

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="p-6 bg-white border-b border-slate-100 flex justify-between items-center shadow-sm relative z-10">
        <div className="flex items-center gap-6">
          <h2 className="text-xl font-black text-slate-800 tracking-tight">技師管理 <span className="text-slate-300 ml-1">STAFF</span></h2>
          <div className="flex bg-slate-50 p-1 rounded-2xl border border-slate-100">
            {['active', 'inactive'].map(tab => (
              <button 
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                  activeTab === tab ? "bg-white text-violet-600 shadow-sm" : "text-slate-400 hover:text-slate-600"
                )}
              >
                {tab === 'active' ? '在職' : '離職/休假'}
              </button>
            ))}
          </div>
        </div>
        <button 
          onClick={() => { setEditingStaff({ name: '', gender: 'F', status: 'available', icNumber: '', phone: '', nationality: 'Malaysian', initialWallet: 0, useOverride: false, commissionType: 'PERCENT', commissionValue: 0, tiers: [], store_id: currentStore?.id }); setShowEdit(true); }}
          className="bg-violet-600 text-white p-4 px-8 rounded-2xl font-black text-[11px] uppercase tracking-[0.2em] shadow-xl shadow-violet-200 hover:scale-105 active:scale-95 transition-all flex items-center gap-3"
        >
          <Plus size={18} /> 新增技師 (ADD STAFF)
        </button>
      </div>

      {!canCreateStaffLogin && (
        <div className="mx-6 mt-6 p-5 bg-amber-50 border border-amber-100 rounded-[2rem]">
          <div className="text-sm font-black text-amber-800">免費版限制：僅 1 個 Admin 可登入 POS</div>
          <div className="text-[10px] font-bold text-amber-700 uppercase tracking-widest mt-2">可建立員工 / 技師檔案，但建立 4 位 PIN 與員工登入需升級訂閱</div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 custom-scrollbar pb-32">
        <div className="md:col-span-2 lg:col-span-3 grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">在職技師</div>
            <div className="text-2xl font-black text-slate-900">{staffSummary.total}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">在崗</div>
            <div className="text-2xl font-black text-emerald-600">{staffSummary.onDuty}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">忙碌</div>
            <div className="text-2xl font-black text-amber-600">{staffSummary.busy}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">可接單</div>
            <div className="text-2xl font-black text-violet-600">{staffSummary.available}</div>
          </div>
        </div>
        {filtered.map((s: any) => (
          (() => {
            const therapistSummary = buildTherapistSummary(orderHistory || [], { id: s.id } as any, 0);
            const assignedRoom = getTherapistAssignedRoom(rooms || [], orderHistory || [], { id: s.id } as any);
            const serviceQueue = getTherapistServiceQueue(orderHistory || [], { id: s.id } as any);
            return (
          <motion.div 
            layout
            key={s.id} 
            className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/50 flex flex-col gap-6 relative overflow-hidden group hover:border-violet-200 transition-colors"
          >
            <div className="flex items-start justify-between relative z-10">
              <div className="flex items-center gap-5">
                <div className="w-16 h-16 rounded-[1.8rem] bg-slate-50 text-slate-400 flex items-center justify-center font-black text-2xl shadow-inner border border-slate-100 group-hover:scale-110 group-hover:bg-violet-50 group-hover:text-violet-600 transition-all">
                  {s.name[0]}
                </div>
                <div>
                  <div className="font-black text-lg text-slate-800 leading-tight">{s.name}</div>
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">ID: {s.id} • {s.gender === 'F' ? 'FEMALE' : 'MALE'}</div>
                  <div className="text-[9px] font-black text-violet-500 uppercase tracking-widest mt-2">{stores.find((x:any) => x.id === s.store_id)?.name || s.store_id || 'UNASSIGNED STORE'}</div>
                </div>
              </div>
              <div className={cn(
                "px-3 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest shadow-sm",
                s.status === 'available' || s.status === 'ONLINE' ? "bg-emerald-50 text-emerald-600" : s.status === 'busy' || s.status === 'BUSY' ? "bg-amber-50 text-amber-600" : "bg-rose-50 text-rose-600"
              )}>
                {s.status}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 rounded-3xl border border-slate-100/50">
                <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">錢包餘額 Wallet</div>
                <div className="text-xl font-black font-mono text-slate-900">RM {(s.wallet_balance || s.balance || 0).toFixed(2)}</div>
              </div>
              <div className="p-4 bg-slate-50 rounded-3xl border border-slate-100/50">
                <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">服務次數 Count</div>
                <div className="text-xl font-black font-mono text-slate-900">{s.count || 0}</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 bg-emerald-50 rounded-2xl">
                <div className="text-[8px] font-black text-emerald-500 uppercase tracking-widest">今日訂單</div>
                <div className="text-lg font-black text-emerald-700 mt-1">{therapistSummary.todayOrders}</div>
              </div>
              <div className="p-3 bg-violet-50 rounded-2xl">
                <div className="text-[8px] font-black text-violet-500 uppercase tracking-widest">今日銷售</div>
                <div className="text-sm font-black text-violet-700 mt-1">RM {therapistSummary.todaySales.toFixed(2)}</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-2xl">
                <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest">當前房間</div>
                <div className="text-sm font-black text-slate-700 mt-1">{assignedRoom?.name || '未分配'}</div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-3xl border border-slate-100/50 space-y-2">
              <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest">技能與隊列</div>
              <div className="flex flex-wrap gap-2">
                {(s.skills || []).length > 0 ? (s.skills || []).slice(0, 4).map((skill: string) => (
                  <span key={skill} className="px-3 py-1 rounded-full bg-white border border-slate-100 text-[8px] font-black uppercase tracking-widest text-slate-600">{skill}</span>
                )) : (
                  <span className="text-[9px] font-bold text-slate-400">尚未設定技能</span>
                )}
              </div>
              <div className="text-[9px] font-bold text-slate-500">
                {serviceQueue[0] ? `目前待處理：${serviceQueue[0].status}` : '目前沒有待處理服務'}
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-3xl border border-slate-100/50 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest">值班狀態 Duty Status</div>
                  <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1">
                    {getDefaultDutyStatus(s.dutyStatus)}
                  </div>
                </div>
                <div className={cn(
                  "px-3 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest",
                  getDefaultDutyStatus(s.dutyStatus) === 'ON_DUTY'
                    ? 'bg-emerald-100 text-emerald-700'
                    : getDefaultDutyStatus(s.dutyStatus) === 'BREAK'
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-rose-100 text-rose-700'
                )}>
                  {getDefaultDutyStatus(s.dutyStatus)}
                </div>
              </div>
              <select
                value={getDefaultDutyStatus(s.dutyStatus)}
                onChange={e => handleDutyStatusChange(s, e.target.value)}
                className="w-full bg-white rounded-2xl px-4 py-3 text-[10px] font-black uppercase tracking-widest outline-none border border-slate-100"
              >
                {dutyStatusOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-3">
              <button onClick={() => { setEditingStaff(s); setShowEdit(true); }} className="flex-1 p-4 bg-slate-50 text-slate-500 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-900 hover:text-white transition-all shadow-sm">編輯檔案 Edit</button>
              <button 
                onClick={() => { if(confirm(`確定刪除技師 ${s.name} 嗎？`)) setStaff((p:any)=>p.filter((x:any)=>x.id!==s.id)) }} 
                className="w-14 p-4 bg-rose-50 text-rose-400 rounded-2xl flex items-center justify-center hover:bg-rose-500 hover:text-white transition-all shadow-sm"
              >
                <Trash2 size={18}/>
              </button>
            </div>

            <div className="absolute right-0 bottom-0 opacity-[0.03] scale-150 grayscale rotate-12 -mr-4 -mb-4 transition-transform group-hover:scale-[1.7]">
              {s.gender === 'F' ? '👩🏽' : '👨🏽'}
            </div>
          </motion.div>
            );
          })()
        ))}
      </div>

      <AnimatePresence>
        {showEdit && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] flex items-center justify-center p-6 backdrop-blur-xl bg-slate-900/40">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="bg-white w-full max-w-2xl rounded-[3rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
              <div className="p-8 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
                <h3 className="text-xl font-black text-slate-800">技師檔案管理 <span className="text-slate-300 ml-1">PROFILE</span></h3>
                <button onClick={() => setShowEdit(false)} className="w-12 h-12 bg-white border border-slate-100 rounded-2xl flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-500 transition-all shadow-sm">✕</button>
              </div>
              <div className="p-8 overflow-y-auto space-y-8 custom-scrollbar">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">姓名 NAME</label>
                    <input type="text" value={editingStaff.name} onChange={e => setEditingStaff({...editingStaff, name: e.target.value})} className="w-full p-5 bg-slate-50 rounded-2xl border border-transparent focus:border-violet-200 outline-none font-bold text-sm" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">性別 GENDER</label>
                    <div className="flex bg-slate-50 p-1 rounded-2xl border border-slate-100">
                      {['M', 'F'].map(g => (
                        <button key={g} onClick={() => setEditingStaff({...editingStaff, gender: g})} className={cn("flex-1 py-4 rounded-xl text-xs font-black transition-all", editingStaff.gender === g ? "bg-white text-violet-600 shadow-sm" : "text-slate-400")}>{g === 'M' ? '男 Male' : '女 Female'}</button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">身份證/護照 NRIC/Passport</label>
                    <input type="text" value={editingStaff.icNumber || ''} onChange={e => setEditingStaff({...editingStaff, icNumber: e.target.value})} className="w-full p-5 bg-slate-50 rounded-2xl border border-transparent focus:border-violet-200 outline-none font-bold text-sm" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">電話號碼 PHONE</label>
                    <input type="tel" value={editingStaff.phone || ''} onChange={e => setEditingStaff({...editingStaff, phone: e.target.value})} className="w-full p-5 bg-slate-50 rounded-2xl border border-transparent focus:border-violet-200 outline-none font-bold text-sm" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">國籍 NATIONALITY</label>
                    <input type="text" value={editingStaff.nationality || ''} onChange={e => setEditingStaff({...editingStaff, nationality: e.target.value})} className="w-full p-5 bg-slate-50 rounded-2xl border border-transparent focus:border-violet-200 outline-none font-bold text-sm" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">登錄密碼 PIN (4-digit)</label>
                    <input
                      type="password"
                      maxLength={4}
                      value={editingStaff.pin || ''}
                      disabled={!canCreateStaffLogin}
                      onChange={e => setEditingStaff({...editingStaff, pin: e.target.value})}
                      placeholder={canCreateStaffLogin ? '輸入 4 位 PIN' : '升級後可建立 PIN'}
                      className={cn(
                        "w-full p-5 rounded-2xl border border-transparent outline-none font-bold text-sm text-center tracking-[1em]",
                        canCreateStaffLogin ? "bg-slate-50 focus:border-violet-200" : "bg-slate-100 text-slate-300 cursor-not-allowed"
                      )}
                    />
                    {!canCreateStaffLogin && (
                      <div className="text-[9px] font-black text-amber-600 uppercase tracking-widest">免費版僅可記錄員工資料，PIN 登入需升級</div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">職位 POSITION</label>
                    <select value={editingStaff.position || 'JUNIOR'} onChange={e => setEditingStaff({...editingStaff, position: e.target.value})} className="w-full p-5 bg-slate-50 rounded-2xl border border-transparent focus:border-violet-200 outline-none font-bold text-sm">
                        <option value="JUNIOR">初級技師 Junior</option>
                        <option value="SENIOR">高級技師 Senior</option>
                        <option value="MASTER">大師級 Master</option>
                        <option value="SUPERVISOR">主管 Supervisor</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">所屬門店 STORE</label>
                    <select
                      value={editingStaff.store_id || currentStore?.id || ''}
                      disabled={!allowCrossStoreAssign}
                      onChange={e => setEditingStaff({...editingStaff, store_id: e.target.value})}
                      className={cn(
                        "w-full p-5 rounded-2xl border border-transparent outline-none font-bold text-sm",
                        allowCrossStoreAssign ? "bg-slate-50 focus:border-violet-200" : "bg-slate-100 text-slate-400 cursor-not-allowed"
                      )}
                    >
                      {stores.map((store:any) => <option key={store.id} value={store.id}>{store.name}</option>)}
                    </select>
                    {!allowCrossStoreAssign && (
                      <div className="text-[9px] font-black text-amber-600 uppercase tracking-widest">此角色建立員工時會自動綁定目前門店</div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">專業技能 SKILLS</label>
                    <div className="flex flex-wrap gap-2 p-4 bg-slate-50 rounded-2xl min-h-[100px]">
                      {['泰式按摩', '精油理疗', '足底反射', '头部理疗', '美容护理'].map(skill => (
                        <button 
                          key={skill}
                          onClick={() => {
                            const current = editingStaff.skills || [];
                            setEditingStaff({
                              ...editingStaff,
                              skills: current.includes(skill) ? current.filter((s:any)=>s!==skill) : [...current, skill]
                            });
                          }}
                          className={cn(
                            "px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all",
                            (editingStaff.skills || []).includes(skill) ? "bg-violet-600 text-white" : "bg-white text-slate-400 border border-slate-100"
                          )}
                        >
                          {skill}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-slate-50">
                   <div className="flex items-center gap-2 mb-2">
                      <div className="w-1 h-4 bg-violet-600 rounded-full" />
                      <h4 className="text-[10px] font-black text-slate-800 uppercase tracking-widest">財務設定 Financial</h4>
                   </div>

                   <div className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100 flex items-center justify-between">
                      <div>
                        <h4 className="font-black text-slate-800 text-xs">個人佣金規則覆蓋</h4>
                        <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Override Global Rules</p>
                      </div>
                      <div 
                        className={cn("w-12 h-6 rounded-full p-1 cursor-pointer transition-all", editingStaff.useOverride ? "bg-violet-600" : "bg-slate-300")}
                        onClick={() => setEditingStaff({...editingStaff, useOverride: !editingStaff.useOverride})}
                      >
                         <div className={cn("w-4 h-4 bg-white rounded-full transition-all shadow-sm", editingStaff.useOverride ? "translate-x-6" : "translate-x-0")}></div>
                      </div>
                   </div>

                   {editingStaff.useOverride && (
                     <div className="space-y-6 p-6 bg-violet-50/30 rounded-[2rem] border border-violet-100">
                       <div className="grid grid-cols-3 gap-2">
                         {['PERCENT', 'FIXED', 'TIERED'].map(type => (
                           <button 
                             key={type}
                             onClick={() => setEditingStaff({...editingStaff, commissionType: type})}
                             className={cn(
                               "py-3 rounded-xl text-[9px] font-black uppercase transition-all border",
                               editingStaff.commissionType === type ? "bg-slate-900 text-white border-slate-900 shadow-md" : "bg-white text-slate-400 border-slate-100"
                             )}
                           >
                             {type === 'PERCENT' ? '百分比 %' : type === 'FIXED' ? '固定 RM' : '階梯 Tiered'}
                           </button>
                         ))}
                       </div>

                       {editingStaff.commissionType !== 'TIERED' ? (
                         <div className="space-y-2">
                           <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">{editingStaff.commissionType === 'PERCENT' ? '佣金比例 (%)' : '每項佣金 (RM)'}</label>
                           <input 
                             type="number" 
                             value={editingStaff.commissionValue || ''} 
                             onChange={e => setEditingStaff({...editingStaff, commissionValue: parseFloat(e.target.value)})} 
                             className="w-full p-5 bg-white rounded-2xl border border-slate-100 focus:border-violet-200 outline-none font-black text-xl font-mono" 
                             placeholder="0.00"
                           />
                         </div>
                       ) : (
                         <div className="space-y-4">
                            <div className="flex items-center justify-between px-1">
                              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">階梯規則 (TIERS)</label>
                              <button 
                                onClick={() => {
                                  const tiers = editingStaff.tiers || [];
                                  setEditingStaff({...editingStaff, tiers: [...tiers, { min: 0, max: 999, value: 0, type: 'PERCENT' }]});
                                }}
                                className="text-[9px] font-black text-violet-600 uppercase tracking-widest flex items-center gap-1"
                              >
                                <Plus size={10} /> 新增階梯
                              </button>
                            </div>
                            <div className="space-y-3">
                               {(editingStaff.tiers || []).map((tier: any, tIdx: number) => (
                                 <div key={tIdx} className="flex gap-2 items-end bg-white p-4 rounded-2xl border border-slate-100 shadow-sm relative group">
                                    <div className="flex-1 space-y-1">
                                      <span className="text-[7px] font-black text-slate-300 uppercase">Min RM</span>
                                      <input type="number" value={tier.min} onChange={e => {
                                        const newTiers = [...editingStaff.tiers];
                                        newTiers[tIdx].min = parseFloat(e.target.value);
                                        setEditingStaff({...editingStaff, tiers: newTiers});
                                      }} className="w-full p-2 bg-slate-50 rounded-lg text-xs font-bold outline-none" />
                                    </div>
                                    <div className="flex-1 space-y-1">
                                      <span className="text-[7px] font-black text-slate-300 uppercase">Max RM</span>
                                      <input type="number" value={tier.max} onChange={e => {
                                        const newTiers = [...editingStaff.tiers];
                                        newTiers[tIdx].max = parseFloat(e.target.value);
                                        setEditingStaff({...editingStaff, tiers: newTiers});
                                      }} className="w-full p-2 bg-slate-50 rounded-lg text-xs font-bold outline-none" />
                                    </div>
                                    <div className="flex-1 space-y-1">
                                      <select value={tier.type} onChange={e => {
                                        const newTiers = [...editingStaff.tiers];
                                        newTiers[tIdx].type = e.target.value;
                                        setEditingStaff({...editingStaff, tiers: newTiers});
                                      }} className="w-full p-2 bg-slate-50 rounded-lg text-[10px] font-bold outline-none uppercase">
                                        <option value="PERCENT">%</option>
                                        <option value="FIXED">RM</option>
                                      </select>
                                    </div>
                                    <div className="flex-1 space-y-1">
                                      <span className="text-[7px] font-black text-slate-300 uppercase">Value</span>
                                      <input type="number" value={tier.value} onChange={e => {
                                        const newTiers = [...editingStaff.tiers];
                                        newTiers[tIdx].value = parseFloat(e.target.value);
                                        setEditingStaff({...editingStaff, tiers: newTiers});
                                      }} className="w-full p-2 bg-slate-50 rounded-lg text-xs font-bold outline-none" />
                                    </div>
                                    <button 
                                      onClick={() => {
                                        setEditingStaff({...editingStaff, tiers: editingStaff.tiers.filter((_:any, i:number)=>i!==tIdx)});
                                      }}
                                      className="p-2 text-rose-300 hover:text-rose-500 transition-colors"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                 </div>
                               ))}
                            </div>
                         </div>
                       )}
                     </div>
                   )}

                   <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">初始錢包餘額 Initial Wallet</label>
                        <input type="number" value={editingStaff.wallet_balance || editingStaff.balance || 0} onChange={e => setEditingStaff({...editingStaff, wallet_balance: parseFloat(e.target.value)})} className="w-full p-5 bg-slate-50 rounded-2xl border border-transparent focus:border-violet-200 outline-none font-bold text-sm" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">狀態 STATUS</label>
                        <select value={editingStaff.status} onChange={e => setEditingStaff({...editingStaff, status: e.target.value})} className="w-full p-5 bg-slate-50 rounded-2xl border border-transparent focus:border-violet-200 outline-none font-bold text-sm">
                          <option value="available">空閒 Available</option>
                          <option value="busy">忙碌 Busy</option>
                          <option value="OFF">休假 Off</option>
                          <option value="inactive">離職 Inactive</option>
                        </select>
                      </div>
                   </div>
                </div>
              </div>
              <div className="p-8 bg-slate-50 flex gap-4">
                <button onClick={() => setShowEdit(false)} className="flex-1 py-5 bg-white border border-slate-100 text-slate-400 rounded-3xl font-black text-[11px] uppercase tracking-widest hover:bg-slate-100 transition-all">取消 Cancel</button>
                <button onClick={handleSave} className="flex-[2] py-5 bg-violet-600 text-white rounded-3xl font-black text-[11px] uppercase tracking-widest shadow-xl shadow-violet-200 hover:scale-[1.02] active:scale-95 transition-all">儲存檔案 SAVE CHANGES</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const CommissionView = ({ orderHistory, staff }: any) => {
  const { customers, withdrawCommission, setVouchers, currentUser, currentStore } = usePos();
  const [activeTab, setActiveTab] = useState('REPORTS');
  const [showWithdrawModal, setShowWithdrawModal] = useState<any>(null);
  const [withdrawAmt, setWithdrawAmt] = useState('');
  const [managerPin, setManagerPin] = useState('');
  const [showPinInput, setShowPinInput] = useState(false);

  const storeScopedOrders = filterOrdersByStore(orderHistory, currentStore);
  const storeScopedStaff = filterStaffByStore(staff, currentStore);
  const scopedOrders = filterOrderHistoryByRole(storeScopedOrders, currentUser);
  const scopedStaff = filterCommissionStaffByRole(storeScopedStaff, currentUser);
  const totalSales = scopedOrders.filter((h:any) => h.status !== 'voided').reduce((s:any, h:any) => s + (h.grandTotal || 0), 0);
  
  // Dynamic calculation for display
  const totalComm = scopedStaff.reduce((acc: number, s: any) => acc + (s.balance || 0), 0) + 
                    (currentUser?.role === 'Therapist' ? 0 : customers.reduce((acc: number, c: any) => acc + (c.pending_commission || 0), 0));
  const commissionSummary = {
    staffCount: scopedStaff.length,
    pendingStaff: scopedStaff.reduce((acc: number, s: any) => acc + Number(s.balance || 0), 0),
    pendingAgent: currentUser?.role === 'Therapist' ? 0 : customers.reduce((acc: number, c: any) => acc + Number(c.pending_commission || 0), 0),
    totalPending: totalComm
  };

  const handleWithdraw = () => {
    if (!showWithdrawModal || !withdrawAmt) return;
    const amount = parseFloat(withdrawAmt);
    const balance = showWithdrawModal.balance || showWithdrawModal.pending_commission || 0;
    const type = showWithdrawModal.type === 'Agent' ? 'AGENT' : 'STAFF';

    if (amount > balance && !managerPin) {
      setShowPinInput(true);
      return;
    }

    withdrawCommission(type, showWithdrawModal.id, amount, managerPin);
    setShowWithdrawModal(null);
    setWithdrawAmt('');
    setManagerPin('');
    setShowPinInput(false);
  };

  const paymentSplit = scopedOrders.reduce((acc: any, o: any) => {
    if (o.payment) {
      o.payment.lines.forEach((l: any) => {
        acc[l.method] = (acc[l.method] || 0) + l.amt;
      });
    }
    return acc;
  }, {});

  const catRanking = scopedOrders.reduce((acc: any, o: any) => {
    o.items.forEach((i: any) => {
      acc[i.cat] = (acc[i.cat] || 0) + (i.price * i.qty);
    });
    return acc;
  }, {});

  return (
    <div className="p-5 flex flex-col h-full bg-slate-50 pb-32">
      <div className="flex items-center justify-between mb-8 px-2">
         <h1 className="text-xl font-black">{activeTab === 'REPORTS' ? (currentUser?.role === 'Therapist' ? '我的服務報表 (MY REPORTS)' : '桌鋪報表 (REPORTS)') : (currentUser?.role === 'Therapist' ? '我的佣金 (MY COMMISSION)' : '佣金管理 (COMMISSION)')}</h1>
         <div className="flex bg-slate-200/50 p-1 rounded-xl">
           <button onClick={() => setActiveTab('REPORTS')} className={cn("px-4 py-2 rounded-lg text-[10px] font-black tracking-widest", activeTab === 'REPORTS' ? "bg-white shadow-sm" : "opacity-40")}>報表</button>
           <button onClick={() => setActiveTab('PAYOUT')} className={cn("px-4 py-2 rounded-lg text-[10px] font-black tracking-widest", activeTab === 'PAYOUT' ? "bg-white shadow-sm" : "opacity-40")}>發放</button>
         </div>
      </div>

      {activeTab === 'REPORTS' ? (
        <div className="flex-1 overflow-y-auto space-y-6">
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            <div className="p-4 bg-white rounded-2xl border border-slate-100">
              <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">技師數</div>
              <div className="text-2xl font-black text-slate-900">{commissionSummary.staffCount}</div>
            </div>
            <div className="p-4 bg-white rounded-2xl border border-slate-100">
              <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">待結算提成</div>
              <div className="text-2xl font-black text-violet-600">RM {commissionSummary.pendingStaff.toFixed(2)}</div>
            </div>
            <div className="p-4 bg-white rounded-2xl border border-slate-100">
              <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Agent 待提成</div>
              <div className="text-2xl font-black text-amber-600">RM {commissionSummary.pendingAgent.toFixed(2)}</div>
            </div>
            <div className="p-4 bg-white rounded-2xl border border-slate-100">
              <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">當前分店</div>
              <div className="text-lg font-black text-slate-900">{currentStore?.name || '未選擇'}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-5">
            <div className="p-8 bg-slate-900 text-white rounded-[3rem] shadow-2xl relative overflow-hidden">
               <div className="text-[9px] font-black opacity-40 uppercase mb-2 tracking-[0.2em] relative z-10 text-slate-400">Total Net Sales</div>
               <div className="text-3xl font-black font-mono tracking-tighter relative z-10">RM {totalSales.toFixed(2)}</div>
               <TrendingUp size={80} className="absolute -bottom-4 -right-4 opacity-10 transform scale-125" />
            </div>
            <div className="p-8 bg-white rounded-[3rem] border border-slate-100 shadow-sm relative overflow-hidden group">
               <div className="text-[9px] font-black opacity-30 uppercase mb-2 tracking-[0.2em] text-slate-500">Staff Commission</div>
               <div className="text-3xl font-black font-mono text-violet-600 tracking-tighter">RM {totalComm.toFixed(2)}</div>
               <div className="absolute top-4 right-4 w-12 h-12 rounded-2xl bg-violet-50 flex items-center justify-center text-violet-500 group-hover:scale-110 transition-transform"><TrendingUp size={24}/></div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-5">
            <div className="bg-white rounded-[3rem] border border-slate-100 p-8 shadow-sm">
               <h3 className="text-[10px] font-black opacity-30 uppercase mb-4 tracking-[0.2em]">支付方式 (PAYMENTS)</h3>
               <div className="space-y-3">
                  {Object.entries(paymentSplit).map(([method, amt]: any) => (
                    <div key={method} className="flex justify-between items-center">
                       <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{method}</span>
                       <span className="text-xs font-black font-mono">RM {amt.toFixed(2)}</span>
                    </div>
                  ))}
               </div>
            </div>
            <div className="bg-white rounded-[3rem] border border-slate-100 p-8 shadow-sm">
               <h3 className="text-[10px] font-black opacity-30 uppercase mb-4 tracking-[0.2em]">項目佔比 (CATEGORIES)</h3>
               <div className="space-y-3">
                  {Object.entries(catRanking).map(([cat, amt]: any) => (
                    <div key={cat} className="flex justify-between items-center">
                       <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{cat}</span>
                       <span className="text-xs font-black font-mono">RM {amt.toFixed(2)}</span>
                    </div>
                  ))}
               </div>
            </div>
          </div>

          <div className="bg-white rounded-[3rem] border border-slate-100 p-8 shadow-sm">
            <h3 className="text-[10px] font-black opacity-30 uppercase mb-6 tracking-[0.2em] px-2">技師與Agent佣金餘額 (BALANCES)</h3>
            <div className="space-y-4">
              {scopedStaff.filter((s:any) => (s.balance || 0) > 0).length === 0 && (currentUser?.role === 'Therapist' || customers.filter((c:any) => (c.pending_commission || 0) > 0).length === 0) && (
                <div className="text-center text-slate-400 text-[10px] font-black uppercase tracking-widest py-10">目前沒有可顯示的提成資料</div>
              )}
              {scopedStaff.filter((s:any) => (s.balance || 0) > 0).map((s: any, idx: number) => (
                <div key={`staff-${idx}`} className="flex items-center justify-between p-5 bg-slate-50/50 rounded-[2rem] border border-slate-100/50 mb-2">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center text-slate-400 font-black text-xs">{s.name[0]}</div>
                    <div>
                      <div className="font-black text-sm text-slate-800">{s.name}</div>
                      <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest">STAFF · {(s.count || 0)} SERVICES</div>
                    </div>
                  </div>
                  <div className="text-right flex items-center gap-4">
                    <div>
                      <div className="text-[8px] font-black opacity-20 uppercase tracking-widest mb-1">待結算</div>
                      <div className="font-black font-mono text-sm text-violet-600">RM {(s.balance || 0).toFixed(2)}</div>
                    </div>
                    {currentUser?.role !== 'Therapist' && <button onClick={() => setShowWithdrawModal(s)} className="p-3 bg-slate-900 text-white rounded-xl active:scale-95 transition-all"><DollarSign size={16}/></button>}
                  </div>
                </div>
              ))}
              {currentUser?.role !== 'Therapist' && customers.filter((c:any) => (c.pending_commission || 0) > 0).map((c: any, idx: number) => (
                <div key={`agent-${idx}`} className="flex items-center justify-between p-5 bg-amber-50/30 rounded-[2rem] border border-amber-100/50 mb-2">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center text-amber-500 font-black text-xs">{c.name[0]}</div>
                    <div>
                      <div className="font-black text-sm text-slate-800">{c.name}</div>
                      <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest">AGENT / REFERRER</div>
                    </div>
                  </div>
                  <div className="text-right flex items-center gap-4">
                    <div>
                      <div className="text-[8px] font-black opacity-20 uppercase tracking-widest mb-1">待提成</div>
                      <div className="font-black font-mono text-amber-600">RM {(c.pending_commission || 0).toFixed(2)}</div>
                    </div>
                    <button onClick={() => setShowWithdrawModal(c)} className="p-3 bg-slate-900 text-white rounded-xl active:scale-95 transition-all"><DollarSign size={16}/></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto space-y-4">
          <div className="bg-violet-600 rounded-[3rem] p-8 text-white mb-6 shadow-xl shadow-violet-100">
             <div className="text-[10px] font-black opacity-60 uppercase tracking-[0.2em] mb-2">Total Outstanding Commission</div>
             <div className="text-4xl font-black font-mono tracking-tighter">RM {totalComm.toFixed(2)}</div>
          </div>
          
          <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm text-center">
             <div className="p-6 bg-slate-50 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4 text-slate-300">
                <ShieldCheck size={40}/>
             </div>
             <p className="text-xs font-bold text-slate-500 max-w-xs mx-auto">所有佣金計算規則與提現審批均由系統自動記錄並存入審計日誌。超額提現需要管理員 PIN 碼授權。</p>
          </div>
        </div>
      )}

      {/* Withdrawal Modal */}
      <AnimatePresence>
        {showWithdrawModal && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-[3rem] p-10 w-full max-w-sm shadow-2xl">
              <h2 className="text-2xl font-black mb-2 text-slate-800">提現結算</h2>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-8">{showWithdrawModal.name} · 可用餘額: RM {(showWithdrawModal.balance || showWithdrawModal.pending_commission || 0).toFixed(2)}</p>
              
              <div className="space-y-4 mb-8">
                <div className="relative">
                  <input type="number" placeholder="輸入提現金額" value={withdrawAmt} onChange={e => setWithdrawAmt(e.target.value)} className="w-full p-5 bg-slate-50 rounded-2xl outline-none font-black text-xl font-mono text-center" />
                </div>
                
                {showPinInput && (
                  <div className="p-5 bg-rose-50 rounded-2xl border border-rose-100">
                    <label className="text-[8px] font-black uppercase text-rose-500 block mb-2 tracking-widest text-center">Manager PIN Required (Excess Withdrawal)</label>
                    <input type="password" placeholder="ENTER PIN" value={managerPin} onChange={e => setManagerPin(e.target.value)} className="w-full p-4 bg-white rounded-xl outline-none font-black text-center tracking-widest" />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button onClick={() => { setShowWithdrawModal(null); setWithdrawAmt(''); setShowPinInput(false); }} className="py-4 bg-slate-100 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500">取消</button>
                <button 
                  onClick={handleWithdraw}
                  disabled={(parseFloat(withdrawAmt || '0') || 0) > (showWithdrawModal.balance ?? showWithdrawModal.pending_commission ?? 0)}
                  className="py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl disabled:opacity-40 disabled:grayscale"
                >
                  確認放款
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const AdminDashboardView = () => {
  const {
    orderHistory,
    staff,
    customers,
    vouchers,
    subscriptionPolicy,
    currentUser,
    currentStore,
    stores,
    setCurrentStore,
    appointments,
    setAppointments,
    rooms,
    inventory,
    setView
  } = usePos() as any;
  const canViewReports = canPerformAction(currentUser?.role, 'reports.view');
  const managerBoard = buildManagerSchedulingBoard(staff, appointments, orderHistory, rooms, currentStore);
  const storeKpiHome = buildStoreKpiHome(appointments, orderHistory, rooms, staff, inventory, currentStore);
  const ownerBusinessHome = buildOwnerBusinessHome(stores || [], appointments, orderHistory, rooms, staff, inventory);
  const canViewOwnerBusinessHome = currentUser?.role === 'Owner' || currentUser?.role === 'Admin';
  const canViewStoreKpiHome =
    currentUser?.role === 'Manager' || currentUser?.role === 'Admin' || currentUser?.role === 'Owner';
  const canViewManagerBoard =
    currentUser?.role === 'Manager' || currentUser?.role === 'Admin' || currentUser?.role === 'Owner';
  const canViewRoleDashboardColumn =
    canViewOwnerBusinessHome || canViewStoreKpiHome || canViewManagerBoard;
  const subscriptionBadge = getSubscriptionBadge({ plan_code: subscriptionPolicy?.isPaid ? 'PRO' : 'FREE', tax_addon_enabled: subscriptionPolicy?.canUseTaxReports ? 1 : 0 });
  const dashboardQuickActions = [
    { id: 'DASHBOARD', label: '首頁', view: 'DASHBOARD' as const },
    { id: 'ROOM', label: '房態', view: 'ROOM' as const },
    { id: 'INVENTORY', label: '庫存', view: 'INVENTORY' as const },
    { id: 'REPORTS', label: '報表', view: 'REPORTS' as const }
  ];
  const getHealthBadgeClass = (health: string) =>
    health === '擁擠'
      ? 'bg-rose-50 text-rose-600 border border-rose-100'
      : health === '注意'
        ? 'bg-amber-50 text-amber-600 border border-amber-100'
        : 'bg-emerald-50 text-emerald-600 border border-emerald-100';
  const storeHealthBadgeClass =
    getHealthBadgeClass(storeKpiHome.health);
  const drillIntoStore = (storeId: string, nextView?: any) => {
    const targetStore = (stores || []).find((store: any) => store.id === storeId) || null;
    if (targetStore) {
      setCurrentStore(targetStore);
    }
    if (nextView) {
      setView(nextView);
    }
  };
  const dashboardEmptyStateClass = 'p-5 bg-slate-50 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-300';
  const subtleDashboardEmptyStateClass = 'text-[9px] font-black text-slate-300 uppercase tracking-widest';
  const openCurrentStoreView = (nextView: 'DASHBOARD' | 'ROOM' | 'INVENTORY' | 'REPORTS') => {
    if (currentStore?.id) {
      drillIntoStore(currentStore.id, nextView);
      return;
    }
    setView(nextView);
  };

  // Mock data for charts based on real history
  const salesByDay = [
    { name: 'Mon', sales: 4000 },
    { name: 'Tue', sales: 3000 },
    { name: 'Wed', sales: 2000 },
    { name: 'Thu', sales: 2780 },
    { name: 'Fri', sales: 1890 },
    { name: 'Sat', sales: 2390 },
    { name: 'Sun', sales: 3490 },
  ];

  const catData = [
    { name: '身體按摩', value: 400, color: '#8b5cf6' },
    { name: '足部護理', value: 300, color: '#3b82f6' },
    { name: '美容護理', value: 300, color: '#ec4899' },
    { name: '零售', value: 200, color: '#10b981' },
  ];

  const stats = [
    { label: '今日營收', value: `RM ${orderHistory.filter(o => o.status === 'paid').reduce((s,o)=>s+o.grandTotal,0).toFixed(2)}`, icon: <DollarSign size={20}/>, color: 'text-violet-600', bg: 'bg-violet-50' },
    { label: '訂單數', value: orderHistory.length, icon: <FileText size={20}/>, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: '平均客單價', value: `RM ${(orderHistory.reduce((s,o)=>s+o.grandTotal,0) / (orderHistory.length || 1)).toFixed(2)}`, icon: <TrendingUp size={20}/>, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: '待審核提現', value: vouchers.filter(v => v.type === 'WTH' && v.status === 'PENDING').length, icon: <Shield size={20}/>, color: 'text-rose-600', bg: 'bg-rose-50' },
  ];

  return (
    <div className="p-8 pb-32 bg-slate-50 min-h-full">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">核心數據看板</h1>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mt-2">DASHBOARD & PERFORMANCE METRICS</p>
          </div>
          <div className="flex gap-2">
             <button className="px-6 py-3 bg-white border border-slate-200 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-sm">Last 7 Days</button>
             <button
               onClick={() => {
                if (!canViewReports) {
                  alert('你的角色不能導出或查看完整報表。');
                  return;
                }
                 if (!subscriptionPolicy?.canExport) {
                   alert('免費版不可導出報表。請升級到月費或年費方案，或先啟用 7 天試用。');
                   return;
                 }
                if (!currentUser?.pin) {
                  alert('缺少登入 PIN，無法導出。');
                  return;
                }
                const now = Date.now();
                const monthStart = new Date();
                monthStart.setDate(1);
                monthStart.setHours(0, 0, 0, 0);
                void downloadReceiptsCsv(currentUser.pin, {
                  from: monthStart.getTime(),
                  to: now
                }).catch((e) => {
                  alert(e.message || '報表導出失敗');
                });
               }}
               className="px-6 py-3 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl"
             >
               Export CSV
             </button>
             <button
               onClick={() => {
                 if (!canViewReports) {
                   alert('你的角色不能導出或查看完整報表。');
                   return;
                 }
                 if (!subscriptionPolicy?.canExport) {
                   alert('免費版不可導出報表。請升級到月費或年費方案，或先啟用 7 天試用。');
                   return;
                 }
                 if (!currentUser?.pin) {
                   alert('缺少登入 PIN，無法導出。');
                   return;
                 }
                 const now = Date.now();
                 const monthStart = new Date();
                 monthStart.setDate(1);
                 monthStart.setHours(0, 0, 0, 0);
                 void downloadSalesSummaryPdf(currentUser.pin, {
                   from: monthStart.getTime(),
                   to: now,
                   storeId: currentStore?.id,
                   storeName: currentStore?.name
                 }).catch((e) => {
                   alert(e.message || 'PDF 報表導出失敗');
                 });
               }}
               className="px-6 py-3 bg-violet-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl"
             >
               Export PDF
             </button>
          </div>
        </header>

        {subscriptionPolicy?.isExpiredTrial && (
          <div className="p-5 bg-amber-50 border border-amber-100 rounded-[2rem] text-amber-800">
            <div className="font-black text-sm">7 天試用已到期</div>
            <div className="text-[10px] font-bold uppercase tracking-widest mt-2">系統已回到免費版限制，目前僅可查看最近 30 天且不可導出。若要恢復完整歷史與導出，請升級訂閱。</div>
          </div>
        )}

        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">當前分店</div>
            <div className="text-lg font-black text-slate-900">{currentStore?.name || '未選擇'}</div>
            <div className="text-[9px] font-bold text-slate-300 uppercase tracking-widest mt-2">{currentUser?.role || 'No Role'}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">版本狀態</div>
            <div className="inline-flex px-3 py-1 rounded-2xl bg-slate-900 text-white text-[9px] font-black uppercase tracking-widest">{subscriptionBadge.label}</div>
            <div className="text-[10px] font-bold text-slate-500 mt-3">
              {subscriptionPolicy?.canExport ? '可導出完整報表' : '目前不可導出完整報表'}
            </div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">總風險數</div>
            <div className="text-2xl font-black text-rose-600">{ownerBusinessHome.summary.totalRiskCount || 0}</div>
            <div className="text-[10px] font-bold text-slate-500 mt-3">老闆 / Admin 跨店關注摘要</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">門店待關注</div>
            <div className="text-2xl font-black text-amber-600">{storeKpiHome.alerts.totalAttentionItems || 0}</div>
            <div className="text-[10px] font-bold text-slate-500 mt-3">
              {storeKpiHome.alerts.totalAttentionItems ? '需即時處理' : '今日無阻塞'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-6">
          {stats.map((s, i) => (
            <div key={i} className="p-8 bg-white rounded-[3rem] border border-slate-100 shadow-sm space-y-4">
              <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center", s.bg, s.color)}>
                 {s.icon}
              </div>
              <div>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{s.label}</p>
                <p className="text-2xl font-black font-mono tracking-tighter text-slate-900 mt-1">{s.value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-8">
          <div className="col-span-2 bg-white p-10 rounded-[4rem] border border-slate-100 shadow-sm flex flex-col h-[400px]">
             <div className="flex justify-between items-center mb-8">
                <h3 className="font-black text-slate-800 text-sm uppercase tracking-widest">銷售額趨勢 (Sales Trend)</h3>
                <div className="flex gap-4 text-[9px] font-black uppercase text-slate-300">
                   <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-violet-600"/> Gross Revenue</div>
                </div>
             </div>
             <div className="flex-1 w-full">
               <ResponsiveContainer width="100%" height="100%">
                 <LineChart data={salesByDay}>
                   <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                   <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 900, fill: '#cbd5e1' }} dy={10} />
                   <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 900, fill: '#cbd5e1' }} dx={-10} />
                   <Tooltip 
                     contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '16px' }}
                     itemStyle={{ fontSize: '12px', fontWeight: 900, textTransform: 'uppercase' }}
                   />
                   <Line type="monotone" dataKey="sales" stroke="#8b5cf6" strokeWidth={4} dot={{ r: 6, strokeWidth: 0, fill: '#8b5cf6' }} activeDot={{ r: 8, strokeWidth: 0 }} />
                 </LineChart>
               </ResponsiveContainer>
             </div>
          </div>

          <div className="bg-white p-10 rounded-[4rem] border border-slate-100 shadow-sm flex flex-col h-[400px]">
             <h3 className="font-black text-slate-800 text-sm uppercase tracking-widest mb-8">熱門分類 (Top Categories)</h3>
             <div className="flex-1 w-full relative">
               <ResponsiveContainer width="100%" height="100%">
                 <PieChart>
                   <Pie
                     data={catData}
                     cx="50%"
                     cy="50%"
                     innerRadius={70}
                     outerRadius={100}
                     paddingAngle={8}
                     dataKey="value"
                   >
                     {catData.map((entry, index) => (
                       <Cell key={`cell-${index}`} fill={entry.color} />
                     ))}
                   </Pie>
                   <Tooltip />
                 </PieChart>
               </ResponsiveContainer>
               <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Total</span>
                  <span className="text-xl font-black text-slate-800">1,200</span>
               </div>
             </div>
             <div className="space-y-3 mt-4">
                {catData.map((c, i) => (
                  <div key={i} className="flex items-center justify-between">
                     <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: c.color }} />
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{c.name}</span>
                     </div>
                     <span className="text-[10px] font-black text-slate-800">RM {c.value}k</span>
                  </div>
                ))}
             </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8">
          {canViewRoleDashboardColumn ? (
            <div className="space-y-6">
              {canViewOwnerBusinessHome ? (
                <>
                  <div className="bg-white rounded-[2.5rem] p-6 border border-slate-100 shadow-sm space-y-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">老闆經營首頁</div>
                        <div className="text-[9px] font-bold text-slate-300 uppercase tracking-widest mt-2">
                          Cross-Store Business Home
                        </div>
                      </div>
                      <div className="px-4 py-2 bg-slate-100 rounded-2xl text-[9px] font-black text-slate-500 uppercase tracking-widest">
                        Owner / Admin Only
                      </div>
                    </div>

                    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                      <div className="p-4 bg-slate-50 rounded-2xl">
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">總營收</div>
                        <div className="text-2xl font-black text-slate-900 mt-2">{formatCurrency(ownerBusinessHome.summary.totalRevenue)}</div>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-2xl">
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">完成單</div>
                        <div className="text-2xl font-black text-slate-900 mt-2">{ownerBusinessHome.summary.completedOrders}</div>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-2xl">
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">總預約</div>
                        <div className="text-2xl font-black text-slate-900 mt-2">{ownerBusinessHome.summary.totalAppointments}</div>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-2xl">
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">進行中服務</div>
                        <div className="text-2xl font-black text-slate-900 mt-2">{ownerBusinessHome.summary.inProgressServices}</div>
                      </div>
                      <div className="p-4 bg-rose-50 rounded-2xl">
                        <div className="text-[9px] font-black text-rose-500 uppercase tracking-widest">總風險數</div>
                        <div className="text-2xl font-black text-rose-700 mt-2">{ownerBusinessHome.summary.totalRiskCount || 0}</div>
                      </div>
                    </div>
                  </div>

                  <div className="grid xl:grid-cols-2 gap-6">
                    <div className="bg-white rounded-[2.5rem] p-6 border border-slate-100 shadow-sm space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">分店排行</div>
                        <div className="text-[9px] font-bold text-slate-300 uppercase tracking-widest">Revenue Ranking</div>
                      </div>
                      {ownerBusinessHome.storeRankings.length === 0 ? (
                        <div className={dashboardEmptyStateClass}>
                          目前沒有可顯示的分店資料
                        </div>
                      ) : (
                        ownerBusinessHome.storeRankings.map((ranking: any, index: number) => (
                          <div key={ranking.storeId} className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between gap-4">
                            <div className="min-w-0">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-2xl bg-slate-900 text-white flex items-center justify-center text-[10px] font-black">
                                  #{index + 1}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-sm font-black text-slate-900 truncate">{ranking.storeName}</div>
                                  <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                                    完成單 {ranking.completedOrders} · 預約 {ranking.appointments}
                                  </div>
                                </div>
                              </div>
                              <div className="text-lg font-black text-slate-900 mt-3">{formatCurrency(ranking.revenue)}</div>
                            </div>
                            <button
                              onClick={() => drillIntoStore(ranking.storeId)}
                              className="px-4 py-3 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shrink-0"
                            >
                              查看分店
                            </button>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="bg-white rounded-[2.5rem] p-6 border border-slate-100 shadow-sm space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">多店健康度</div>
                        <div className="text-[9px] font-bold text-slate-300 uppercase tracking-widest">Health Badges</div>
                      </div>
                      {ownerBusinessHome.storeHealth.length === 0 ? (
                        <div className={dashboardEmptyStateClass}>
                          目前沒有可顯示的健康狀態
                        </div>
                      ) : (
                        <div className="grid md:grid-cols-2 gap-3">
                          {ownerBusinessHome.storeHealth.map((row: any) => {
                            const risk = ownerBusinessHome.storeRisks.find((item: any) => item.storeId === row.storeId);
                            return (
                              <div key={row.storeId} className="p-4 bg-slate-50 rounded-2xl space-y-3">
                                <div className="flex items-center justify-between gap-3">
                                  <div className="text-sm font-black text-slate-900">{row.storeName}</div>
                                  <div className={cn('px-3 py-1 rounded-2xl text-[9px] font-black uppercase tracking-widest', getHealthBadgeClass(row.health))}>
                                    {row.health}
                                  </div>
                                </div>
                                <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                                  衝突 {risk?.conflictedAppointments || 0} · 未分配 {risk?.unassignedAppointments || 0} · 低庫存 {risk?.lowStockItems || 0}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="bg-white rounded-[2.5rem] p-6 border border-slate-100 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">分店營運風險</div>
                      <div className="text-[9px] font-bold text-slate-300 uppercase tracking-widest">Risk Cards</div>
                    </div>
                    {ownerBusinessHome.storeRisks.length === 0 ? (
                      <div className={dashboardEmptyStateClass}>
                        目前沒有可顯示的風險資料
                      </div>
                    ) : (
                      ownerBusinessHome.storeRisks.map((risk: any) => {
                        const healthRow = ownerBusinessHome.storeHealth.find((row: any) => row.storeId === risk.storeId);

                        return (
                          <div key={risk.storeId} className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between gap-4">
                            <div className="min-w-0">
                              <div className="flex items-center gap-3">
                                <div className="text-sm font-black text-slate-900">{risk.storeName}</div>
                                {healthRow ? (
                                  <div
                                    className={cn(
                                      'px-3 py-1 rounded-2xl text-[9px] font-black uppercase tracking-widest',
                                      getHealthBadgeClass(healthRow.health)
                                    )}
                                  >
                                    {healthRow.health}
                                  </div>
                                ) : null}
                              </div>
                              <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-2">
                                衝突 {risk.conflictedAppointments} · 未分配 {risk.unassignedAppointments} · 低庫存 {risk.lowStockItems} · 可用房偏少 {risk.lowVacancy ? '是' : '否'}
                              </div>
                              <div className="text-[10px] font-bold text-slate-500 mt-3">
                                {(risk.conflictedAppointments + risk.unassignedAppointments + risk.lowStockItems + (risk.lowVacancy ? 1 : 0)) > 0
                                  ? '需即時跟進'
                                  : '狀態正常'}
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2 justify-end shrink-0">
                              <button
                                onClick={() => drillIntoStore(risk.storeId, 'DASHBOARD')}
                                className="px-4 py-3 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest"
                              >
                                首頁
                              </button>
                              <button
                                onClick={() => drillIntoStore(risk.storeId, 'ROOM')}
                                className="px-4 py-3 bg-white border border-slate-200 rounded-2xl font-black text-[10px] uppercase tracking-widest"
                              >
                                房態
                              </button>
                              <button
                                onClick={() => drillIntoStore(risk.storeId, 'INVENTORY')}
                                className="px-4 py-3 bg-white border border-slate-200 rounded-2xl font-black text-[10px] uppercase tracking-widest"
                              >
                                庫存
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className="bg-white rounded-[2.5rem] p-6 border border-slate-100 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">老闆快捷入口</div>
                      <div className="text-[9px] font-bold text-slate-300 uppercase tracking-widest">
                        {currentStore?.name || 'Current Store'}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {dashboardQuickActions.map((action) => (
                        <button
                          key={action.id}
                          onClick={() => openCurrentStoreView(action.view)}
                          disabled={action.id === 'REPORTS' && !canViewReports}
                          className={cn(
                            'px-4 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest',
                            action.id === 'DASHBOARD'
                              ? 'bg-slate-900 text-white'
                              : 'bg-white border border-slate-200',
                            action.id === 'REPORTS' ? 'disabled:opacity-40 disabled:grayscale' : ''
                          )}
                        >
                          {action.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : null}

              {canViewStoreKpiHome ? (
                <>
                  <div className="bg-white rounded-[2.5rem] p-6 border border-slate-100 shadow-sm space-y-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">門店 KPI 首頁</div>
                        <div className="text-[9px] font-bold text-slate-300 uppercase tracking-widest mt-2">
                          {currentStore?.name || 'Current Store'} · Store Operations Home
                        </div>
                      </div>
                      <div className={cn('px-4 py-2 rounded-2xl text-[9px] font-black uppercase tracking-widest', storeHealthBadgeClass)}>
                        健康狀態 · {storeKpiHome.health}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                      <div className="p-4 bg-slate-50 rounded-2xl">
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">今日預約</div>
                        <div className="text-2xl font-black text-slate-900 mt-2">{storeKpiHome.summary.todayAppointments}</div>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-2xl">
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">進行中服務</div>
                        <div className="text-2xl font-black text-slate-900 mt-2">{storeKpiHome.summary.inProgressServices}</div>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-2xl">
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">已完成訂單</div>
                        <div className="text-2xl font-black text-slate-900 mt-2">{storeKpiHome.summary.completedOrders}</div>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-2xl">
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">今日營收</div>
                        <div className="text-2xl font-black text-slate-900 mt-2">RM {storeKpiHome.summary.todayRevenue.toFixed(2)}</div>
                      </div>
                      <div className="p-4 bg-amber-50 rounded-2xl">
                        <div className="text-[9px] font-black text-amber-500 uppercase tracking-widest">待關注總數</div>
                        <div className="text-2xl font-black text-amber-700 mt-2">{storeKpiHome.alerts.totalAttentionItems || 0}</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-4 bg-slate-50 rounded-2xl">
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">房態</div>
                        <div className="text-[11px] font-bold text-slate-500 mt-2">
                          空房 {storeKpiHome.roomStatus.vacant} · 使用中 {storeKpiHome.roomStatus.occupied} · 清潔 {storeKpiHome.roomStatus.cleaning}
                        </div>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-2xl">
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">技師狀態</div>
                        <div className="text-[11px] font-bold text-slate-500 mt-2">
                          在崗 {storeKpiHome.staffStatus.onDuty} · 休息 {storeKpiHome.staffStatus.break} · 下班 {storeKpiHome.staffStatus.offDuty}
                        </div>
                      </div>
                    </div>
                    <div className={cn(
                      'p-4 rounded-2xl text-[10px] font-black uppercase tracking-widest',
                      (storeKpiHome.alerts.totalAttentionItems || 0) > 0 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
                    )}>
                      {(storeKpiHome.alerts.totalAttentionItems || 0) > 0 ? `需即時處理 ${storeKpiHome.alerts.totalAttentionItems} 項` : '今日無阻塞'}
                    </div>
                  </div>

                  <div className="bg-white rounded-[2.5rem] p-6 border border-slate-100 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">待關注事項</div>
                      <div className="text-[9px] font-bold text-slate-300 uppercase tracking-widest">Attention Cards</div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-4 bg-amber-50 rounded-2xl">
                        <div className="text-[9px] font-black text-amber-500 uppercase tracking-widest">衝突預約</div>
                        <div className="text-2xl font-black text-slate-900 mt-2">{storeKpiHome.alerts.conflictedAppointments}</div>
                      </div>
                      <div className="p-4 bg-orange-50 rounded-2xl">
                        <div className="text-[9px] font-black text-orange-500 uppercase tracking-widest">未指派預約</div>
                        <div className="text-2xl font-black text-slate-900 mt-2">{storeKpiHome.alerts.unassignedAppointments}</div>
                      </div>
                      <div className="p-4 bg-rose-50 rounded-2xl">
                        <div className="text-[9px] font-black text-rose-500 uppercase tracking-widest">無可用技師</div>
                        <div className="text-2xl font-black text-slate-900 mt-2">{storeKpiHome.alerts.noAvailableTherapistAppointments}</div>
                      </div>
                      <div className="p-4 bg-violet-50 rounded-2xl">
                        <div className="text-[9px] font-black text-violet-500 uppercase tracking-widest">低庫存品項</div>
                        <div className="text-2xl font-black text-slate-900 mt-2">{storeKpiHome.alerts.lowStockItems}</div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-[2.5rem] p-6 border border-slate-100 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">快捷操作</div>
                      <div className="text-[9px] font-bold text-slate-300 uppercase tracking-widest">Quick Actions</div>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {dashboardQuickActions.map((action) => (
                        <button
                          key={action.id}
                          onClick={() => openCurrentStoreView(action.view)}
                          disabled={action.id === 'REPORTS' && !canViewReports}
                          className={cn(
                            'px-4 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest',
                            action.id === 'DASHBOARD'
                              ? 'bg-slate-900 text-white'
                              : 'bg-white border border-slate-200',
                            action.id === 'REPORTS' ? 'disabled:opacity-40 disabled:grayscale' : ''
                          )}
                        >
                          {action.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : null}

              {canViewManagerBoard ? (
                <>
                  <div className="bg-white rounded-[2.5rem] p-6 border border-slate-100 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">經理排班看板</div>
                        <div className="text-[9px] font-bold text-slate-300 uppercase tracking-widest mt-2">Manager Scheduling Board</div>
                      </div>
                      <div className="px-4 py-2 bg-slate-100 rounded-2xl text-[9px] font-black text-slate-500 uppercase tracking-widest">
                        未解決 {managerBoard.unresolvedAppointments.length}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-4 bg-slate-50 rounded-2xl">
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">On Duty</div>
                        <div className="text-2xl font-black text-slate-900 mt-2">{managerBoard.overview.onDutyCount}</div>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-2xl">
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Break</div>
                        <div className="text-2xl font-black text-slate-900 mt-2">{managerBoard.overview.breakCount}</div>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-2xl">
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Off Duty</div>
                        <div className="text-2xl font-black text-slate-900 mt-2">{managerBoard.overview.offDutyCount}</div>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-2xl">
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Scheduled</div>
                        <div className="text-2xl font-black text-slate-900 mt-2">{managerBoard.overview.scheduledCount}</div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-[2.5rem] p-6 border border-slate-100 shadow-sm space-y-4">
                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">待處理預約 / Quick Reassignment</div>
                    {managerBoard.unresolvedAppointments.length === 0 ? (
                      <div className={dashboardEmptyStateClass}>
                        {getEmptyStateCopy('no_pending_appointments')}
                      </div>
                    ) : (
                      managerBoard.unresolvedAppointments.map((appointment: any) => (
                        <div key={appointment.id} className="p-4 bg-slate-50 rounded-2xl space-y-3">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <div className="text-sm font-black text-slate-800">{appointment.name || appointment.id}</div>
                              <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                                {appointment.date} · {appointment.time} · {appointment.assignedStaffName || '未指派技師'}
                              </div>
                            </div>
                            <div className="text-[9px] font-black text-amber-600 uppercase tracking-widest">
                              {appointment.conflicts?.length ? `衝突 ${appointment.conflicts.length}` : '待改派'}
                            </div>
                          </div>

                          {appointment.replacements?.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {appointment.replacements.slice(0, 3).map((member: any) => (
                                <button
                                  key={member.id}
                                  onClick={() => {
                                    setAppointments((prev: any[]) =>
                                      prev.map((row: any) =>
                                        row.id === appointment.id
                                          ? {
                                              ...row,
                                              assignedStaffId: member.id,
                                              assignedStaffName: member.name
                                            }
                                          : row
                                      )
                                    );
                                  }}
                                  className="px-3 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-[9px] font-black uppercase tracking-widest"
                                >
                                  改派 {member.name} {member.dutyStatus === 'BREAK' ? '(BREAK)' : ''}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <div className={subtleDashboardEmptyStateClass}>{getEmptyStateCopy('no_available_staff')}</div>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  <div className="bg-white rounded-[2.5rem] p-6 border border-slate-100 shadow-sm space-y-3">
                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">今日工作量摘要</div>
                    {managerBoard.workloadRows.map((row: any) => (
                      <div key={row.staffId} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                        <div>
                          <div className="text-sm font-black text-slate-800">{row.staffName}</div>
                          <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                            {row.dutyStatus} · APPT {row.appointmentCount} · LIVE {row.inProgressCount}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[9px] font-black text-violet-600 uppercase tracking-widest">{row.assignedRoom || 'NO ROOM'}</div>
                          <div className={cn(
                            'text-[8px] font-black uppercase tracking-widest mt-2',
                            row.canTakeNextBooking ? 'text-emerald-500' : 'text-amber-500'
                          )}>
                            {row.canTakeNextBooking ? 'Ready Next' : 'Busy'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : null}
            </div>
          ) : null}

           <div className="bg-white p-10 rounded-[4rem] border border-slate-100 shadow-sm">
              <h3 className="font-black text-slate-800 text-sm uppercase tracking-widest mb-6">技師表現榜 (Best Therapists)</h3>
              <div className="space-y-4">
                 {staff.slice(0, 5).map((s: any, i: number) => (
                   <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-3xl">
                      <div className="flex items-center gap-4">
                         <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center font-black text-slate-900 border border-slate-100">{i+1}</div>
                         <div>
                            <div className="text-xs font-black text-slate-800">{s.name}</div>
                            <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{s.position}</div>
                         </div>
                      </div>
                      <div className="text-right">
                         <div className="text-xs font-black text-violet-600">{s.count || 0} 服務</div>
                         <div className="text-[8px] font-black text-slate-300 uppercase">RM {(s.wallet_balance || 0).toFixed(2)}</div>
                      </div>
                   </div>
                 ))}
              </div>
           </div>

           <div className="bg-white p-10 rounded-[4rem] border border-slate-100 shadow-sm">
              <h3 className="font-black text-slate-800 text-sm uppercase tracking-widest mb-6">最近審計日誌 (Security Audit)</h3>
              <div className="space-y-3">
                 {orderHistory.slice(0, 6).map((o: any, i: number) => (
                   <div key={i} className="flex items-center justify-between p-3 border-b border-slate-50 last:border-0">
                      <div className="flex items-center gap-3">
                         <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center">
                            <Shield size={14} className="text-slate-400"/>
                         </div>
                         <div>
                            <div className="text-[10px] font-black text-slate-700 uppercase">{o.id}</div>
                            <div className="text-[7px] font-black text-slate-300 uppercase">{new Date(o.timestamp).toLocaleString()}</div>
                         </div>
                      </div>
                      <div className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[7px] font-black uppercase tracking-tighter shadow-sm border border-emerald-100">Verified Sale</div>
                   </div>
                 ))}
              </div>
              <button className="w-full mt-6 py-4 border-2 border-dashed border-slate-100 rounded-2xl text-[9px] font-black text-slate-300 uppercase tracking-[0.2em] hover:border-violet-200 hover:text-violet-400 transition-all">View All Logs</button>
           </div>
        </div>
      </div>
    </div>
  );
};

export const AgentManagementView = ({ customers, setCustomers }: any) => {
  const [showAdd, setShowAdd] = useState(false);
  const [editingAgent, setEditingAgent] = useState<any>(null);

  const agents = customers.filter((c: any) => c.type === 'Agent');
  const agentSummary = {
    total: agents.length,
    active: agents.filter((a: any) => Number(a.pending_commission || 0) > 0 || Number(a.wallet_balance || 0) > 0).length,
    wallet: agents.reduce((sum: number, a: any) => sum + Number(a.wallet_balance || 0), 0),
    pending: agents.reduce((sum: number, a: any) => sum + Number(a.pending_commission || 0), 0)
  };

  return (
    <div className="p-8 pb-32 bg-slate-50 min-h-full">
      <div className="flex items-center justify-between mb-10 px-2 max-w-7xl mx-auto">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">外部代理管理</h1>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mt-2">AGENT & GUIDE PARTNERSHIPS</p>
        </div>
        <button 
          onClick={() => { setEditingAgent({ name: '', phone: '', commissionType: 'PERCENT', commissionValue: 10, type: 'Agent' }); setShowAdd(true); }}
          className="p-5 bg-slate-900 text-white rounded-2xl shadow-xl active:scale-95 transition-all flex items-center gap-3"
        >
          <Plus size={20}/>
          <span className="text-xs font-black uppercase tracking-widest">新增代理</span>
        </button>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-2 xl:grid-cols-4 gap-3 mb-8">
        <div className="p-4 bg-white rounded-2xl border border-slate-100">
          <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Agent 總數</div>
          <div className="text-2xl font-black text-slate-900">{agentSummary.total}</div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-slate-100">
          <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">活躍 Agent</div>
          <div className="text-2xl font-black text-violet-600">{agentSummary.active}</div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-slate-100">
          <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">錢包總額</div>
          <div className="text-2xl font-black text-emerald-600">RM {agentSummary.wallet.toFixed(2)}</div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-slate-100">
          <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">待提成</div>
          <div className="text-2xl font-black text-amber-600">RM {agentSummary.pending.toFixed(2)}</div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {agents.map((a: any) => (
          <div key={a.id} className="bg-white rounded-[3rem] p-8 border border-slate-100 shadow-sm relative overflow-hidden group">
            <div className="flex justify-between items-start mb-6">
               <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-violet-50 rounded-[1.8rem] flex items-center justify-center text-violet-500">
                     <Briefcase size={28}/>
                  </div>
                  <div>
                    <h3 className="font-black text-slate-800 text-lg">{a.name}</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{a.phone}</p>
                  </div>
               </div>
               <button onClick={() => { setEditingAgent(a); setShowAdd(true); }} className="text-[9px] font-black text-slate-300 uppercase tracking-widest hover:text-violet-600 transition-colors">Edit</button>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
               <div className="p-4 bg-slate-50 rounded-2xl">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Comm. Rate</p>
                  <p className="font-black text-slate-800 text-sm">{a.commissionValue}{a.commissionType === 'PERCENT' ? '%' : ' RM'}</p>
               </div>
               <div className="p-4 bg-slate-50 rounded-2xl">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Wallet Balance</p>
                  <p className="font-black text-emerald-600 text-sm">RM {(a.wallet_balance || 0).toFixed(2)}</p>
               </div>
            </div>

            <div className="p-4 bg-violet-50 rounded-2xl mb-6">
              <p className="text-[8px] font-black text-violet-500 uppercase tracking-widest mb-1">待提成 / 摘要</p>
              <p className="font-black text-violet-700 text-sm">RM {(a.pending_commission || 0).toFixed(2)}</p>
            </div>

            <div className="flex gap-2">
               <button className="flex-1 py-3 bg-slate-100 text-slate-500 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-slate-200 transition-all">歷史單據</button>
               <button className="flex-1 py-3 bg-violet-600 text-white rounded-xl text-[9px] font-black uppercase tracking-widest shadow-xl shadow-violet-100 hover:scale-105 transition-all">提款結算</button>
            </div>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {showAdd && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-md">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-[3rem] p-10 w-full max-w-sm shadow-2xl">
              <h2 className="text-2xl font-black mb-8 text-slate-800 italic underline">代理商資料設定</h2>
              <div className="space-y-4 mb-10">
                 <div className="space-y-1">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">代理名稱 Agent Name</label>
                    <input type="text" value={editingAgent.name} onChange={e => setEditingAgent({...editingAgent, name: e.target.value})} className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold" />
                 </div>
                 <div className="space-y-1">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">聯繫電話 Phone</label>
                    <input type="tel" value={editingAgent.phone} onChange={e => setEditingAgent({...editingAgent, phone: e.target.value})} className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold" />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                       <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">佣金數值 Ratio</label>
                       <input type="number" value={editingAgent.commissionValue} onChange={e => setEditingAgent({...editingAgent, commissionValue: parseFloat(e.target.value)})} className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold" />
                    </div>
                    <div className="space-y-1">
                       <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">類型 Type</label>
                       <select value={editingAgent.commissionType} onChange={e => setEditingAgent({...editingAgent, commissionType: e.target.value})} className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-black text-[10px] uppercase">
                          <option value="PERCENT">百分比 %</option>
                          <option value="FIXED">固定 RM</option>
                       </select>
                    </div>
                 </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <button onClick={() => setShowAdd(false)} className="py-4 bg-slate-100 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500">取消</button>
                <button 
                  onClick={() => {
                    const next = editingAgent.id ? customers.map((c:any) => c.id === editingAgent.id ? editingAgent : c) : [...customers, { ...editingAgent, id: `AG-${Date.now()}` }];
                    setCustomers(next);
                    setShowAdd(false);
                  }}
                  className="py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest"
                >
                  保存更新
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const VoucherApprovalView = () => {
  const { vouchers, setVouchers, approveWithdrawal } = usePos();
  const [showPinModal, setShowPinModal] = useState<any>(null);
  const [pin, setPin] = useState('');

  const pending = vouchers.filter(v => v.status === 'PENDING');
  const approved = vouchers.filter((v: any) => v.status === 'APPROVED');
  const rejected = vouchers.filter((v: any) => v.status === 'REJECTED');
  const totalPendingAmount = pending.reduce((sum: number, v: any) => sum + Number(v.amount || 0), 0);

  const handleApprove = (vId: string) => {
    const success = approveWithdrawal(vId, pin);
    if (success) {
      setShowPinModal(null);
      setPin('');
    }
  };

  return (
    <div className="p-8 pb-32 bg-slate-50 min-h-full">
      <div className="flex items-center justify-between mb-10 px-2 max-w-7xl mx-auto">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">提現與單據審核</h1>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mt-2">FINANCIAL APPROVALS WORKFLOW</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto space-y-4">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">待審筆數</div>
            <div className="text-2xl font-black text-amber-600">{pending.length}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">待審金額</div>
            <div className="text-2xl font-black text-rose-600">RM {totalPendingAmount.toFixed(2)}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">已核准</div>
            <div className="text-2xl font-black text-emerald-600">{approved.length}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-100">
            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">已拒絕</div>
            <div className="text-2xl font-black text-slate-900">{rejected.length}</div>
          </div>
        </div>

        {pending.length === 0 ? (
          <div className="h-96 flex flex-col items-center justify-center text-slate-300 opacity-20 gap-6">
             <ShieldCheck size={120} strokeWidth={1} />
             <p className="text-xl font-black uppercase tracking-[0.3em]">目前沒有待審單據</p>
          </div>
        ) : (
          pending.map((v: any) => (
            <div key={v.id} className="p-8 bg-white rounded-[3rem] border border-slate-100 shadow-sm flex items-center justify-between">
               <div className="flex items-center gap-6">
                  <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-[2rem] flex items-center justify-center border border-rose-100">
                     <DollarSign size={32}/>
                  </div>
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <span className="text-lg font-black text-slate-800">{v.recipientName || 'External Payout'}</span>
                      <span className="px-2 py-0.5 bg-slate-100 rounded text-[8px] font-black text-slate-400 uppercase tracking-widest">{v.number}</span>
                      <span className="px-2 py-0.5 bg-amber-50 rounded text-[8px] font-black text-amber-600 uppercase tracking-widest">待審</span>
                    </div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                       <User size={10}/> 申請人: {v.operator} • <Clock size={10}/> {new Date(v.createdAt || v.timestamp).toLocaleString()}
                    </div>
                  </div>
               </div>

               <div className="flex items-center gap-8">
                  <div className="text-right">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">申請金額</p>
                    <p className="text-2xl font-black font-mono text-rose-600">RM {v.amount.toFixed(2)}</p>
                  </div>
                  <div className="flex gap-2">
                     <button className="px-6 py-4 bg-slate-100 text-slate-400 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-rose-50 hover:text-rose-600 transition-all">Reject</button>
                     <button onClick={() => setShowPinModal(v)} className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl active:scale-95 transition-all">Approve</button>
                  </div>
               </div>
            </div>
          ))
        )}
      </div>

      <AnimatePresence>
        {showPinModal && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-[3rem] p-10 w-full max-w-sm shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-slate-50/50 rounded-bl-full -mr-10 -mt-10 pointer-events-none" />
              <ShieldCheck size={80} className="text-slate-100 absolute -top-4 -right-4" />

              <h2 className="text-2xl font-black mb-2 text-slate-800">安全驗證</h2>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-8">需管理員 PIN 碼以核准此筆提現</p>
              
              <div className="space-y-6 mb-10">
                 <div className="text-center p-6 bg-slate-50 rounded-3xl border border-slate-100">
                    <div className="text-[9px] font-black text-slate-300 uppercase tracking-tighter mb-2">Payout Destination</div>
                    <div className="text-sm font-black text-slate-700">{showPinModal.recipientName}</div>
                    <div className="text-xl font-black text-rose-600 font-mono mt-1">RM {showPinModal.amount.toFixed(2)}</div>
                 </div>
                 <input 
                  type="password" 
                  maxLength={4} 
                  placeholder="ENTER PIN" 
                  value={pin} 
                  onChange={e => setPin(e.target.value)} 
                  className="w-full p-6 bg-slate-900 text-white rounded-2xl outline-none font-black text-center text-2xl tracking-[1em]" 
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button onClick={() => { setShowPinModal(null); setPin(''); }} className="py-4 bg-slate-100 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500">Back</button>
                <button onClick={() => handleApprove(showPinModal.id)} className="py-4 bg-violet-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl">Confirm Auth</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
