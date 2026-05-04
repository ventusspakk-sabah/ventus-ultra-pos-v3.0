import { BedDouble, CreditCard, PauseCircle, Plus, ShoppingCart, Trash2, UserRound, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import ActionStrip from '../../components/v3/ActionStrip';
import KpiCard from '../../components/v3/KpiCard';
import WorkspacePanel from '../../components/v3/WorkspacePanel';
import { usePos } from '../../context/PosContext';
import { buildPosWorkbench } from '../../lib/v3/posWorkbench';
import { cn } from '../../lib/utils';
import { v3ShellTokens } from '../../theme/v3/tokens';
import { validateHeadcount } from '../../lib/validateHeadcount';

export default function PosWorkbench() {
  const {
    items,
    cart,
    setCart,
    taxRate,
    pointsUse,
    selectedCustomer,
    isShiftOpen,
    orderService,
    holdOrder,
    setOverlay,
    setPayState,
    setView
  } = usePos() as any;

  const [activeCategory, setActiveCategory] = useState<string>('ALL');

  const categories = useMemo(() => ['ALL', ...Array.from(new Set((items || []).map((item: any) => item.cat || 'General')))], [items]);
  const filteredItems = useMemo(
    () => (activeCategory === 'ALL' ? items : (items || []).filter((item: any) => (item.cat || 'General') === activeCategory)),
    [items, activeCategory]
  );

  const cartTotal = useMemo(() => cart.reduce((sum: number, row: any) => sum + Number(row.price || 0) * Number(row.qty || 0), 0), [cart]);
  const totalWithTax = useMemo(() => cartTotal * (1 + taxRate), [cartTotal, taxRate]);
  const headcount = useMemo(() => validateHeadcount(cart), [cart]);
  const paxM = useMemo(() => cart.reduce((sum: number, row: any) => sum + Number(row.paxM || 0), 0), [cart]);
  const paxF = useMemo(() => cart.reduce((sum: number, row: any) => sum + Number(row.paxF || 0), 0), [cart]);
  const workbench = useMemo(
    () =>
      buildPosWorkbench({
        cart,
        paxM,
        paxF,
        totalWithTax,
        isShiftOpen,
        selectedCustomer
      }),
    [cart, paxM, paxF, totalWithTax, isShiftOpen, selectedCustomer]
  );

  const handleItemSelect = (item: any) => {
    if (!isShiftOpen) {
      setOverlay('SHIFT');
      return;
    }

    const existingIdx = cart.findIndex((row: any) => row.id === item.id);
    if (existingIdx >= 0) {
      const next = [...cart];
      next[existingIdx] = { ...next[existingIdx], qty: Number(next[existingIdx].qty || 0) + 1 };
      setCart(next);
      return;
    }

    setCart((prev: any[]) => [...prev, { ...item, qty: 1, paxM: 0, paxF: 0 }]);
  };

  const handleQty = (index: number, delta: number) => {
    setCart((prev: any[]) =>
      prev
        .map((row: any, idx: number) =>
          idx === index ? { ...row, qty: Math.max(1, Number(row.qty || 1) + delta) } : row
        )
    );
  };

  const handlePax = (index: number, gender: 'paxM' | 'paxF', delta: number) => {
    setCart((prev: any[]) =>
      prev.map((row: any, idx: number) =>
        idx === index ? { ...row, [gender]: Math.max(0, Number(row[gender] || 0) + delta) } : row
      )
    );
  };

  const handleRemove = (index: number) => {
    setCart((prev: any[]) => prev.filter((_: any, idx: number) => idx !== index));
  };

  return (
    <div className="space-y-6">
      <WorkspacePanel
        eyebrow="POS Workstation"
        title="專業收銀工作站"
        subtitle="保留既有商業流程，但把操作與關鍵數字提升到真正的工作站視野。"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-4 gap-4">
          <KpiCard label="應付總額" value={`RM ${workbench.totalWithTax.toFixed(2)}`} hint="含 SST / 扣除前" icon={<CreditCard size={18} />} tone="accent" />
          <KpiCard label="服務數量" value={String(workbench.serviceQty)} hint={`商品總數 ${workbench.itemCount}`} icon={<ShoppingCart size={18} />} tone="default" />
          <KpiCard label="人頭摘要" value={`${workbench.guestCount}`} hint={`男 ${paxM} / 女 ${paxF}`} icon={<Users size={18} />} tone={workbench.isHeadcountBalanced ? 'success' : 'warning'} />
          <KpiCard label="顧客" value={workbench.customerName} hint={isShiftOpen ? '班次已開啟' : '目前未開班'} icon={<UserRound size={18} />} tone={isShiftOpen ? 'default' : 'danger'} />
        </div>
      </WorkspacePanel>

      <div className="grid grid-cols-1 2xl:grid-cols-[1.15fr_1.2fr_0.9fr] gap-6">
        <WorkspacePanel
          eyebrow="Services"
          title="服務與零售選擇"
          subtitle="把高頻項目放在第一視野，縮短收銀員查找與加購時間。"
          actions={
            <ActionStrip>
              {categories.slice(0, 5).map((category) => (
                <button
                  key={category}
                  onClick={() => setActiveCategory(category)}
                  className={cn(
                    'rounded-full px-3 py-2 text-[10px] font-black uppercase tracking-[0.18em] border',
                    activeCategory === category ? 'bg-cyan-400/15 text-cyan-200 border-cyan-400/25' : 'bg-slate-900 border-slate-700 text-slate-400'
                  )}
                >
                  {category}
                </button>
              ))}
            </ActionStrip>
          }
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredItems.map((item: any) => (
              <button
                key={item.id}
                onClick={() => handleItemSelect(item)}
                className="rounded-[1.6rem] border border-slate-800 bg-[#0d1526] p-4 text-left hover:border-cyan-400/35 transition-all min-h-[148px]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-500">{item.cat}</div>
                  {item.isHeadcount ? (
                    <div className="rounded-full px-2 py-1 bg-cyan-400/10 border border-cyan-400/20 text-[9px] font-black text-cyan-200">HEAD</div>
                  ) : null}
                </div>
                <div className="text-lg font-black mt-4 text-slate-100 leading-tight">{item.name}</div>
                <div className="text-2xl font-black tracking-tight mt-5 text-cyan-200">RM {Number(item.price || 0).toFixed(2)}</div>
                <div className="mt-4 inline-flex items-center gap-2 text-[11px] font-black text-slate-400">
                  <Plus size={14} />
                  加入交易
                </div>
              </button>
            ))}
          </div>
        </WorkspacePanel>

        <WorkspacePanel
          eyebrow="Transaction Desk"
          title="當前交易工作台"
          subtitle={workbench.blockReason ? `目前阻擋：${workbench.blockReason}` : '交易條件正常，可以直接掛單、派房或結帳。'}
        >
          <div className="space-y-4">
            {cart.length === 0 ? (
              <div className={cn('rounded-[1.6rem] p-8 text-center text-slate-400', v3ShellTokens.panelMuted)}>
                <ShoppingCart size={32} className="mx-auto mb-3 opacity-40" />
                尚未加入任何服務或商品
              </div>
            ) : (
              cart.map((item: any, index: number) => (
                <div key={`${item.id}-${index}`} className={cn('rounded-[1.6rem] p-4 space-y-4', v3ShellTokens.panelMuted)}>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-lg font-black text-slate-100">{item.name}</div>
                      <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-500 mt-1">{item.cat}</div>
                    </div>
                    <button onClick={() => handleRemove(index)} className="w-11 h-11 rounded-2xl border border-rose-400/20 bg-rose-400/10 text-rose-300 flex items-center justify-center">
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-[#0b1220] border border-slate-800 p-3">
                      <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-500">數量</div>
                      <div className="flex items-center justify-between mt-3">
                        <button onClick={() => handleQty(index, -1)} className="w-9 h-9 rounded-xl border border-slate-700 text-slate-200">-</button>
                        <div className="text-xl font-black">{item.qty}</div>
                        <button onClick={() => handleQty(index, 1)} className="w-9 h-9 rounded-xl border border-slate-700 text-slate-200">+</button>
                      </div>
                    </div>
                    <div className="rounded-2xl bg-[#0b1220] border border-slate-800 p-3">
                      <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-500">小計</div>
                      <div className="text-2xl font-black mt-4 text-cyan-200">RM {(Number(item.price || 0) * Number(item.qty || 0)).toFixed(2)}</div>
                    </div>
                  </div>

                  {(item.isHeadcount || item.type === 'service') ? (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-2xl bg-blue-400/10 border border-blue-400/15 p-3">
                        <div className="text-[10px] font-black uppercase tracking-[0.22em] text-blue-200/80">男 M</div>
                        <div className="flex items-center justify-between mt-3">
                          <button onClick={() => handlePax(index, 'paxM', -1)} className="w-9 h-9 rounded-xl border border-blue-300/20 text-blue-200">-</button>
                          <div className="text-xl font-black text-blue-100">{Number(item.paxM || 0)}</div>
                          <button onClick={() => handlePax(index, 'paxM', 1)} className="w-9 h-9 rounded-xl border border-blue-300/20 text-blue-200">+</button>
                        </div>
                      </div>
                      <div className="rounded-2xl bg-rose-400/10 border border-rose-400/15 p-3">
                        <div className="text-[10px] font-black uppercase tracking-[0.22em] text-rose-200/80">女 F</div>
                        <div className="flex items-center justify-between mt-3">
                          <button onClick={() => handlePax(index, 'paxF', -1)} className="w-9 h-9 rounded-xl border border-rose-300/20 text-rose-200">-</button>
                          <div className="text-xl font-black text-rose-100">{Number(item.paxF || 0)}</div>
                          <button onClick={() => handlePax(index, 'paxF', 1)} className="w-9 h-9 rounded-xl border border-rose-300/20 text-rose-200">+</button>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </WorkspacePanel>

        <WorkspacePanel
          eyebrow="Settlement Rail"
          title="交易摘要與動作"
          subtitle="把顧客、人頭、付款與履約動作集中到同一個決策區。"
        >
          <div className="space-y-4">
            <div className={cn('rounded-[1.6rem] p-4', v3ShellTokens.panelMuted)}>
              <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-500">顧客</div>
              <button onClick={() => setView('CUSTOMER')} className="mt-3 w-full rounded-2xl border border-slate-700 bg-[#0b1220] px-4 py-4 text-left">
                <div className="text-lg font-black text-slate-100">{selectedCustomer?.name || 'Walk-in / 散客'}</div>
                <div className="text-sm text-slate-400 mt-1">點擊切換會員、查看錢包與最近消費</div>
              </button>
            </div>

            <div className={cn('rounded-[1.6rem] p-4 space-y-3', v3ShellTokens.panelMuted)}>
              <div className="flex items-center justify-between text-sm text-slate-400">
                <span>Subtotal</span>
                <span className="font-mono">RM {cartTotal.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between text-sm text-slate-400">
                <span>SST</span>
                <span className="font-mono">RM {(cartTotal * taxRate).toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between text-sm text-slate-400">
                <span>Points</span>
                <span className="font-mono">- RM {(Number(pointsUse || 0) / 100).toFixed(2)}</span>
              </div>
              <div className="pt-3 border-t border-slate-800 flex items-end justify-between">
                <span className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-500">應付總額</span>
                <span className="text-3xl font-black tracking-tight text-cyan-200">RM {(totalWithTax - Number(pointsUse || 0) / 100).toFixed(2)}</span>
              </div>
            </div>

            <div
              className={cn(
                'rounded-[1.6rem] p-4 text-sm font-bold',
                headcount.ok ? 'bg-emerald-400/10 text-emerald-200 border border-emerald-400/15' : 'bg-amber-400/10 text-amber-200 border border-amber-400/15'
              )}
            >
              {headcount.ok ? `人頭已匹配：${headcount.actual}/${headcount.required}` : `人頭未完成：目前 ${headcount.actual}/${headcount.required}`}
            </div>

            <ActionStrip>
              <button
                onClick={() => holdOrder()}
                disabled={cart.length === 0}
                className={cn('rounded-2xl px-4 py-3 text-sm font-black border', cart.length === 0 ? 'opacity-40 cursor-not-allowed border-slate-800 text-slate-600' : 'border-slate-700 text-slate-200 bg-slate-900')}
              >
                <span className="inline-flex items-center gap-2"><PauseCircle size={16} />掛單</span>
              </button>
              <button
                onClick={() => {
                  orderService();
                  setView('ROOM');
                }}
                disabled={!workbench.canOrder}
                className={cn('rounded-2xl px-4 py-3 text-sm font-black border', !workbench.canOrder ? 'opacity-40 cursor-not-allowed border-slate-800 text-slate-600' : 'border-cyan-400/20 bg-cyan-400/10 text-cyan-200')}
              >
                <span className="inline-flex items-center gap-2"><BedDouble size={16} />下單派房</span>
              </button>
              <button
                onClick={() => {
                  setPayState({ total: totalWithTax - Number(pointsUse || 0) / 100, paid: 0, balance: totalWithTax - Number(pointsUse || 0) / 100, lines: [] });
                  setOverlay('PAYMENT');
                }}
                disabled={!workbench.canCheckout}
                className={cn('rounded-2xl px-4 py-3 text-sm font-black border', !workbench.canCheckout ? 'opacity-40 cursor-not-allowed border-slate-800 text-slate-600' : 'border-emerald-400/20 bg-emerald-400/10 text-emerald-200')}
              >
                <span className="inline-flex items-center gap-2"><CreditCard size={16} />立即結帳</span>
              </button>
            </ActionStrip>
          </div>
        </WorkspacePanel>
      </div>
    </div>
  );
}
